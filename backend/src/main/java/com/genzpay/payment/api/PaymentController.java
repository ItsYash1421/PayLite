package com.genzpay.payment.api;

import com.genzpay.common.pagination.PageRequests;
import com.genzpay.common.pagination.PageResponse;
import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.common.time.DayRange;
import com.genzpay.payment.service.PaymentQueryService;
import com.genzpay.payment.service.Receipt;
import com.genzpay.payment.service.ReceiptPdfRenderer;
import com.genzpay.payment.service.ReceiptService;
import com.genzpay.payment.service.WalletPaymentService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/payments")
@PreAuthorize("hasRole('CUSTOMER')")
public class PaymentController {

    private final WalletPaymentService walletPaymentService;
    private final PaymentQueryService queryService;
    private final ReceiptService receipts;
    private final ReceiptPdfRenderer receiptPdf;

    public PaymentController(WalletPaymentService walletPaymentService, PaymentQueryService queryService,
            ReceiptService receipts, ReceiptPdfRenderer receiptPdf) {
        this.walletPaymentService = walletPaymentService;
        this.queryService = queryService;
        this.receipts = receipts;
        this.receiptPdf = receiptPdf;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse pay(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreatePaymentRequest request) {
        return walletPaymentService.pay(user.userId(), request);
    }

    @GetMapping
    public PageResponse<PaymentResponse> list(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "" + PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        DayRange range = from == null && to == null ? null : DayRange.of(from, to);
        return queryService.customerPayments(user.userId(), range, PageRequests.newestFirst(page, size));
    }

    @GetMapping("/{paymentId}")
    public PaymentDetailResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID paymentId) {
        return queryService.customerPayment(user.userId(), paymentId);
    }

    @GetMapping("/{paymentId}/receipt")
    public ResponseEntity<byte[]> receipt(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID paymentId) {
        Receipt receipt = receipts.receipt(user.userId(), paymentId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(receipt.fileName()).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(receiptPdf.render(receipt));
    }
}
