package com.genzpay.merchant.service;

import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.merchant.api.KycResponse;
import com.genzpay.merchant.api.MerchantProfileResponse;
import com.genzpay.merchant.api.SubmitKycRequest;
import com.genzpay.merchant.domain.KycDetails;
import com.genzpay.merchant.domain.Merchant;
import com.genzpay.merchant.domain.MerchantEventType;
import com.genzpay.merchant.domain.MerchantKyc;
import com.genzpay.merchant.repository.MerchantKycRepository;
import java.time.Clock;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MerchantProfileService {

    private final MerchantService merchantService;
    private final MerchantKycRepository kycRepository;
    private final MerchantAuditLog auditLog;
    private final Clock clock;

    public MerchantProfileService(MerchantService merchantService, MerchantKycRepository kycRepository,
            MerchantAuditLog auditLog, Clock clock) {
        this.merchantService = merchantService;
        this.kycRepository = kycRepository;
        this.auditLog = auditLog;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public MerchantProfileResponse profile(UUID merchantId) {
        return view(merchantService.require(merchantId));
    }

    @Transactional
    public MerchantProfileResponse submitKyc(AuthenticatedUser user, SubmitKycRequest request) {
        Merchant merchant = merchantService.lock(user.merchantId());
        merchant.submitKyc(clock.instant());
        KycDetails details = request.toDetails();
        MerchantKyc kyc = kycRepository.findById(merchant.getId())
                .map(existing -> {
                    existing.replaceWith(details);
                    return existing;
                })
                .orElseGet(() -> new MerchantKyc(merchant.getId(), details));
        kycRepository.saveAndFlush(kyc);
        auditLog.record(merchant.getId(), MerchantEventType.KYC_SUBMITTED, user.userId(), null);
        return view(merchant);
    }

    private MerchantProfileResponse view(Merchant merchant) {
        KycResponse kyc = kycRepository.findById(merchant.getId()).map(KycResponse::from).orElse(null);
        return MerchantProfileResponse.of(merchant, kyc);
    }
}
