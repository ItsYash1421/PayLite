package com.genzpay.payment.service;

import com.genzpay.auth.domain.User;
import com.genzpay.auth.repository.UserRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.time.Clock;
import java.time.ZoneId;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReceiptService {

    private final PaymentQueryService payments;
    private final UserRepository users;
    private final ZoneId zone;
    private final Clock clock;

    public ReceiptService(PaymentQueryService payments, UserRepository users, MerchantDashboardProperties dashboard,
            Clock clock) {
        this.payments = payments;
        this.users = users;
        this.zone = dashboard.timezone();
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Receipt receipt(UUID customerUserId, UUID paymentId) {
        User user = users.findById(customerUserId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "User not found"));
        return new Receipt(user.getFullName(), user.getEmail(), payments.customerPayment(customerUserId, paymentId),
                clock.instant(), zone);
    }
}
