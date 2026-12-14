package com.genzpay.payment.service;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.payment.api.PaymentDetailResponse;
import com.genzpay.payment.api.PaymentEventResponse;
import com.genzpay.payment.api.PaymentResponse;
import com.genzpay.payment.api.RefundResponse;
import com.genzpay.payment.domain.Payment;
import com.genzpay.payment.domain.PaymentStatus;
import com.genzpay.payment.repository.PaymentRepository;
import com.genzpay.payment.repository.RefundRepository;
import java.util.UUID;
import java.util.function.Predicate;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class PaymentQueryService {

    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;

    public PaymentQueryService(PaymentRepository paymentRepository, RefundRepository refundRepository) {
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
    }

    public PageResponse<PaymentResponse> customerPayments(UUID customerUserId, Pageable pageable) {
        return PageResponse.of(paymentRepository.findByCustomerUserId(customerUserId, pageable),
                PaymentResponse::from);
    }

    public PaymentDetailResponse customerPayment(UUID customerUserId, UUID paymentId) {
        return detail(paymentId, payment -> payment.isOwnedByCustomer(customerUserId));
    }

    public PageResponse<PaymentResponse> merchantPayments(UUID merchantId, PaymentStatus status, Pageable pageable) {
        var page = status == null
                ? paymentRepository.findByMerchantId(merchantId, pageable)
                : paymentRepository.findByMerchantIdAndStatus(merchantId, status, pageable);
        return PageResponse.of(page, PaymentResponse::from);
    }

    public PaymentDetailResponse merchantPayment(UUID merchantId, UUID paymentId) {
        return detail(paymentId, payment -> payment.belongsToMerchant(merchantId));
    }

    private PaymentDetailResponse detail(UUID paymentId, Predicate<Payment> visible) {
        Payment payment = paymentRepository.findById(paymentId)
                .filter(visible)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Payment not found"));
        return new PaymentDetailResponse(
                PaymentResponse.from(payment),
                payment.getEvents().stream().map(PaymentEventResponse::from).toList(),
                refundRepository.findByPaymentIdOrderByCreatedAtAsc(paymentId).stream()
                        .map(RefundResponse::from).toList());
    }
}
