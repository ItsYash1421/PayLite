package com.genzpay.payment.service;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.common.time.DayRange;
import com.genzpay.merchant.domain.Merchant;
import com.genzpay.merchant.repository.MerchantRepository;
import com.genzpay.payment.api.PaymentDetailResponse;
import com.genzpay.payment.api.PaymentEventResponse;
import com.genzpay.payment.api.PaymentResponse;
import com.genzpay.payment.api.RefundResponse;
import com.genzpay.payment.domain.Payment;
import com.genzpay.payment.domain.PaymentStatus;
import com.genzpay.payment.repository.PaymentRepository;
import com.genzpay.payment.repository.RefundRepository;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class PaymentQueryService {

    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final MerchantRepository merchantRepository;

    private final ZoneId zone;

    public PaymentQueryService(PaymentRepository paymentRepository, RefundRepository refundRepository,
            MerchantRepository merchantRepository, MerchantDashboardProperties dashboard) {
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.merchantRepository = merchantRepository;
        this.zone = dashboard.timezone();
    }

    public PageResponse<PaymentResponse> customerPayments(UUID customerUserId, DayRange range, Pageable pageable) {
        var page = range == null
                ? paymentRepository.findByCustomerUserId(customerUserId, pageable)
                : paymentRepository.findByCustomerUserIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                        customerUserId, range.start(zone), range.end(zone), pageable);
        Map<UUID, String> names = merchantNames(page.map(Payment::getMerchantId).toList());
        return PageResponse.of(page, payment -> PaymentResponse.from(payment, names.get(payment.getMerchantId())));
    }

    public PaymentDetailResponse customerPayment(UUID customerUserId, UUID paymentId) {
        return detail(paymentId, payment -> payment.isOwnedByCustomer(customerUserId),
                payment -> PaymentResponse.from(payment, merchantName(payment.getMerchantId())));
    }

    public PageResponse<PaymentResponse> merchantPayments(UUID merchantId, PaymentStatus status, Pageable pageable) {
        var page = status == null
                ? paymentRepository.findByMerchantId(merchantId, pageable)
                : paymentRepository.findByMerchantIdAndStatus(merchantId, status, pageable);
        return PageResponse.of(page, PaymentResponse::from);
    }

    public PaymentDetailResponse merchantPayment(UUID merchantId, UUID paymentId) {
        return detail(paymentId, payment -> payment.belongsToMerchant(merchantId), PaymentResponse::from);
    }

    private String merchantName(UUID merchantId) {
        return merchantId == null ? null : merchantRepository.findById(merchantId).map(Merchant::getName).orElse(null);
    }

    private Map<UUID, String> merchantNames(List<UUID> merchantIds) {
        var ids = merchantIds.stream().filter(Objects::nonNull).distinct().toList();
        return merchantRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Merchant::getId, Merchant::getName));
    }

    private PaymentDetailResponse detail(UUID paymentId, Predicate<Payment> visible,
            Function<Payment, PaymentResponse> view) {
        Payment payment = paymentRepository.findById(paymentId)
                .filter(visible)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Payment not found"));
        return new PaymentDetailResponse(
                view.apply(payment),
                payment.getEvents().stream().map(PaymentEventResponse::from).toList(),
                refundRepository.findByPaymentIdOrderByCreatedAtAsc(paymentId).stream()
                        .map(RefundResponse::from).toList());
    }
}
