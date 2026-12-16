package com.genzpay.merchant.service;

import com.genzpay.account.service.AccountService;
import com.genzpay.auth.domain.User;
import com.genzpay.auth.repository.UserRepository;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.common.security.Role;
import com.genzpay.ledger.service.LedgerService;
import com.genzpay.merchant.api.AdminMerchantDetailResponse;
import com.genzpay.merchant.api.AdminMerchantSummaryResponse;
import com.genzpay.merchant.api.KycResponse;
import com.genzpay.merchant.domain.Merchant;
import com.genzpay.merchant.domain.MerchantEventType;
import com.genzpay.merchant.domain.MerchantKyc;
import com.genzpay.merchant.domain.MerchantStatus;
import com.genzpay.merchant.domain.PaymentAddress;
import com.genzpay.merchant.repository.MerchantKycRepository;
import com.genzpay.merchant.repository.MerchantRepository;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminMerchantService {

    private final MerchantRepository merchantRepository;
    private final MerchantKycRepository kycRepository;
    private final UserRepository userRepository;
    private final MerchantService merchantService;
    private final MerchantAuditLog auditLog;
    private final MerchantHandles handles;
    private final KycChecks kycChecks;
    private final AccountService accountService;
    private final LedgerService ledgerService;
    private final Clock clock;

    public AdminMerchantService(MerchantRepository merchantRepository, MerchantKycRepository kycRepository,
            UserRepository userRepository, MerchantService merchantService, MerchantAuditLog auditLog,
            MerchantHandles handles, KycChecks kycChecks, AccountService accountService, LedgerService ledgerService,
            Clock clock) {
        this.merchantRepository = merchantRepository;
        this.kycRepository = kycRepository;
        this.userRepository = userRepository;
        this.merchantService = merchantService;
        this.auditLog = auditLog;
        this.handles = handles;
        this.kycChecks = kycChecks;
        this.accountService = accountService;
        this.ledgerService = ledgerService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminMerchantSummaryResponse> list(MerchantStatus status, Pageable pageable) {
        Page<Merchant> page = status == null
                ? merchantRepository.findAll(pageable)
                : merchantRepository.findByStatus(status, pageable);
        List<UUID> ids = page.getContent().stream().map(Merchant::getId).toList();
        Map<UUID, User> owners = userRepository.findByMerchantIdInAndRole(ids, Role.MERCHANT_ADMIN).stream()
                .collect(Collectors.toMap(User::getMerchantId, Function.identity(), (first, second) -> first));
        Map<UUID, MerchantKyc> kycs = kycRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(MerchantKyc::getMerchantId, Function.identity()));
        return PageResponse.of(page, merchant -> summary(merchant, owners.get(merchant.getId()),
                kycs.get(merchant.getId())));
    }

    @Transactional(readOnly = true)
    public AdminMerchantDetailResponse detail(UUID merchantId) {
        Merchant merchant = merchantService.require(merchantId);
        Optional<User> owner = ownerOf(merchantId);
        Optional<MerchantKyc> kyc = kycRepository.findById(merchantId);
        String ownerName = owner.map(User::getFullName).orElse(null);
        return new AdminMerchantDetailResponse(merchant.getId(), merchant.getName(), merchant.getStatus(),
                merchant.getStatusReason(), merchant.getHandle(), PaymentAddress.of(merchant.getHandle()), ownerName,
                owner.map(User::getEmail).orElse(null),
                ledgerService.balanceOf(accountService.settlementOf(merchantId)).paise(), merchant.getCreatedAt(),
                merchant.getKycSubmittedAt(), merchant.getActivatedAt(), kyc.map(KycResponse::from).orElse(null),
                kyc.map(found -> kycChecks.run(found.details(), ownerName)).orElse(List.of()),
                auditLog.history(merchantId));
    }

    @Transactional
    public AdminMerchantDetailResponse approve(UUID merchantId, AuthenticatedUser admin) {
        return review(merchantId, admin, MerchantEventType.APPROVED, null, merchant -> merchant.approve(
                merchant.hasHandle() ? null : handles.generate(merchant.getName()), clock.instant()));
    }

    @Transactional
    public AdminMerchantDetailResponse reject(UUID merchantId, AuthenticatedUser admin, String reason) {
        return review(merchantId, admin, MerchantEventType.REJECTED, reason, merchant -> merchant.reject(reason));
    }

    @Transactional
    public AdminMerchantDetailResponse suspend(UUID merchantId, AuthenticatedUser admin, String reason) {
        return review(merchantId, admin, MerchantEventType.SUSPENDED, reason, merchant -> merchant.suspend(reason));
    }

    @Transactional
    public AdminMerchantDetailResponse reinstate(UUID merchantId, AuthenticatedUser admin) {
        return review(merchantId, admin, MerchantEventType.REINSTATED, null, Merchant::reinstate);
    }

    private AdminMerchantDetailResponse review(UUID merchantId, AuthenticatedUser admin, MerchantEventType event,
            String note, Consumer<Merchant> change) {
        Merchant merchant = merchantService.lock(merchantId);
        change.accept(merchant);
        merchantRepository.saveAndFlush(merchant);
        auditLog.record(merchantId, event, admin.userId(), note);
        return detail(merchantId);
    }

    private Optional<User> ownerOf(UUID merchantId) {
        return userRepository.findFirstByMerchantIdAndRoleOrderByCreatedAtAsc(merchantId, Role.MERCHANT_ADMIN);
    }

    private static AdminMerchantSummaryResponse summary(Merchant merchant, User owner, MerchantKyc kyc) {
        return new AdminMerchantSummaryResponse(merchant.getId(), merchant.getName(), merchant.getStatus(),
                owner == null ? null : owner.getFullName(), owner == null ? null : owner.getEmail(),
                kyc == null ? null : kyc.details().businessType(), kyc == null ? null : kyc.details().city(),
                merchant.getKycSubmittedAt(), merchant.getCreatedAt());
    }
}
