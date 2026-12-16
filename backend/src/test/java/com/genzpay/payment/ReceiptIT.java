package com.genzpay.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.genzpay.auth.api.AuthResponse;
import com.genzpay.support.GatewaySimulator;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class ReceiptIT {

    @Autowired
    private TestApi api;

    @Autowired
    private TestUsers users;

    @Autowired
    private GatewaySimulator gateway;

    private AuthResponse customer;
    private String token;
    private AuthResponse merchant;

    @BeforeEach
    void setUp() throws Exception {
        customer = users.customer();
        token = customer.accessToken();
        merchant = users.merchant();
        gateway.fundWallet(token, 50_000);
    }

    @Test
    void receiptIsAOnePagePdfOfThePayment() throws Exception {
        String paymentId = pay(12_345);
        api.post("/api/v1/merchant/payments/" + paymentId + "/refunds", merchant.accessToken(),
                Map.of("amountPaise", 2_345, "reason", "Short one samosa")).andExpect(status().isCreated());

        byte[] pdf = api.get(receipt(paymentId), token)
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/pdf"))
                .andExpect(header().string("Content-Disposition",
                        "attachment; filename=\"genzpay-receipt-" + paymentId.substring(0, 8) + ".pdf\""))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andReturn().getResponse().getContentAsByteArray();

        assertThat(new String(pdf, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        try (PDDocument document = Loader.loadPDF(pdf)) {
            String text = new PDFTextStripper().getText(document);
            assertThat(document.getNumberOfPages()).isEqualTo(1);
            assertThat(text).contains("Payment receipt", "TEST MODE", "Partly refunded", "123.45",
                    "Paid to Chai Point", "GenzPay wallet", customer.user().fullName(),
                    "Refunded to wallet", "23.45", "Short one samosa", paymentId, "IST");
            assertThat(text.replaceAll("\\s", "")).contains(customer.user().email());
        }
    }

    @Test
    void topUpReceiptShowsTheGateway() throws Exception {
        String topUpId = api.json(api.get("/api/v1/payments?size=1", token)).path("items").path(0).path("id").asText();

        String text = text(api.get(receipt(topUpId), token).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray());

        assertThat(text).contains("Successful", "+", "500.00", "Added to your GenzPay wallet", "Razorpay (test mode)",
                "Gateway reference");
    }

    @Test
    void onlyThePayerGetsTheReceipt() throws Exception {
        String paymentId = pay(5_000);

        api.get(receipt(paymentId), users.customer().accessToken()).andExpect(status().isNotFound());
        api.get(receipt(paymentId), merchant.accessToken()).andExpect(status().isForbidden());
        api.get(receipt(UUID.randomUUID().toString()), token).andExpect(status().isNotFound());
        api.get(receipt(paymentId), null).andExpect(status().isUnauthorized());
    }

    private String pay(long amountPaise) throws Exception {
        var result = api.post("/api/v1/payments", token, Map.of("merchantId", merchant.user().merchantId(),
                "amountPaise", amountPaise, "pin", TestUsers.PIN));
        return api.json(result).path("id").asText();
    }

    private static String text(byte[] pdf) throws Exception {
        try (PDDocument document = Loader.loadPDF(pdf)) {
            return new PDFTextStripper().getText(document);
        }
    }

    private static String receipt(String paymentId) {
        return "/api/v1/payments/" + paymentId + "/receipt";
    }
}
