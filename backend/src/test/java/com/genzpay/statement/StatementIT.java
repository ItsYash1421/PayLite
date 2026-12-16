package com.genzpay.statement;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.genzpay.auth.api.AuthResponse;
import com.genzpay.support.GatewaySimulator;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;

@IntegrationTest
class StatementIT {

    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    @Autowired
    private TestApi api;

    @Autowired
    private TestUsers users;

    @Autowired
    private GatewaySimulator gateway;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private TransactionTemplate transactions;

    private AuthResponse customer;
    private String token;
    private AuthResponse chai;
    private AuthResponse books;
    private LocalDate today;

    @BeforeEach
    void setUp() throws Exception {
        customer = users.customer();
        token = customer.accessToken();
        chai = users.merchant();
        books = users.merchant();
        today = LocalDate.now(INDIA);
    }

    @Test
    void csvListsEveryWalletMovementWithARunningBalance() throws Exception {
        gateway.fundWallet(token, 100_000);
        String coffee = pay(chai, 25_000);
        api.post("/api/v1/merchant/payments/" + coffee + "/refunds", chai.accessToken(),
                Map.of("amountPaise", 5_000, "reason", "Cold coffee")).andExpect(status().isCreated());
        pay(books, 10_000);
        pay(books, 999_999_999);

        var result = api.get(statement(today, today, "CSV"), token)
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "text/csv;charset=UTF-8"))
                .andExpect(header().string("Content-Disposition",
                        "attachment; filename=\"genzpay-statement-" + today + "-to-" + today + ".csv\""))
                .andExpect(header().string("Cache-Control", "no-store"));
        List<String> rows = rows(result.andReturn().getResponse().getContentAsByteArray());

        assertThat(rows.get(0)).isEqualTo(
                "Date,Time,Type,Details,Reference,Money in (INR),Money out (INR),Balance (INR)");
        assertThat(rows.get(1)).isEqualTo(today + ",,Opening balance,,,,,0.00");
        assertThat(rows.subList(2, 6)).extracting(row -> cells(row, 2, 3, 5, 6, 7)).containsExactly(
                "Money added|Added to wallet|1000.00||1000.00",
                "Payment|Paid " + "Chai Point" + "||250.00|750.00",
                "Refund|Refund from " + "Chai Point" + "|50.00||800.00",
                "Payment|Paid " + "Chai Point" + "||100.00|700.00");
        assertThat(cells(rows.get(3), 4)).isEqualTo(coffee.substring(0, 8));
        assertThat(rows.get(6)).isEqualTo(today + ",,Closing balance,,,1050.00,350.00,700.00");
        assertThat(rows).hasSize(7);
        assertThat(api.walletBalance(token)).isEqualTo(70_000);
    }

    @Test
    void openingBalanceCarriesEverythingBeforeTheStartDate() throws Exception {
        gateway.fundWallet(token, 40_000);
        pay(chai, 15_000);

        List<String> later = rows(api.get(statement(today.plusDays(1), today.plusDays(3), "CSV"), token)
                .andReturn().getResponse().getContentAsByteArray());
        List<String> earlier = rows(api.get(statement(today.minusDays(9), today.minusDays(1), "CSV"), token)
                .andReturn().getResponse().getContentAsByteArray());

        assertThat(later).containsExactly(later.get(0),
                today.plusDays(1) + ",,Opening balance,,,,,250.00",
                today.plusDays(3) + ",,Closing balance,,,0.00,0.00,250.00");
        assertThat(earlier.get(1)).endsWith(",0.00");
        assertThat(earlier.get(2)).endsWith(",0.00,0.00,0.00");
    }

    @Test
    void pdfIsATitledStatementWithTotals() throws Exception {
        gateway.fundWallet(token, 50_000);
        pay(chai, 12_000);

        byte[] pdf = api.get(statement(today.minusDays(6), today, "PDF"), token)
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/pdf"))
                .andExpect(header().string("Content-Disposition",
                        "attachment; filename=\"genzpay-statement-" + today.minusDays(6) + "-to-" + today + ".pdf\""))
                .andReturn().getResponse().getContentAsByteArray();

        assertThat(new String(pdf, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        try (PDDocument document = Loader.loadPDF(pdf)) {
            String text = new PDFTextStripper().getText(document);
            assertThat(document.getNumberOfPages()).isEqualTo(1);
            assertThat(text).contains("Wallet statement", "TEST MODE", "Times in IST", customer.user().fullName(),
                    "Paid " + "Chai Point", "Opening balance", "Closing balance", "380.00", "500.00",
                    "Page 1 of 1");
        }
    }

    @Test
    void statementOnlyShowsTheCallersOwnWallet() throws Exception {
        gateway.fundWallet(token, 30_000);
        String other = users.customer().accessToken();

        List<String> rows = rows(api.get(statement(today, today, "CSV"), other)
                .andReturn().getResponse().getContentAsByteArray());

        assertThat(rows).hasSize(3);
        assertThat(rows.get(2)).endsWith(",0.00,0.00,0.00");
    }

    @Test
    void rangesAreCheckedAndOnlyCustomersGetStatements() throws Exception {
        api.get(statement(today, today.minusDays(1), "PDF"), token)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        api.get(statement(today.minusDays(366), today, "PDF"), token)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Pick at most 366 days"));
        api.get(statement(today.minusDays(365), today, "CSV"), token).andExpect(status().isOk());
        api.get("/api/v1/wallet/statement?from=" + today + "&to=" + today + "&format=XLS", token)
                .andExpect(status().isBadRequest());
        api.get(statement(today, today, "PDF"), chai.accessToken()).andExpect(status().isForbidden());
    }

    @Test
    void historyCanBeLimitedToDays() throws Exception {
        gateway.fundWallet(token, 20_000);
        pay(chai, 1_000);

        api.get("/api/v1/payments?from=" + today + "&to=" + today, token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2));
        api.get("/api/v1/payments?from=" + today.minusDays(30) + "&to=" + today.minusDays(1), token)
                .andExpect(jsonPath("$.items.length()").value(0));
        api.get("/api/v1/payments?from=" + today, token)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Give both from and to dates"));
        api.get("/api/v1/payments", token).andExpect(jsonPath("$.items.length()").value(2));
    }

    @Test
    void customDatesFollowIndianDaysToTheSecond() throws Exception {
        gateway.fundWallet(token, 100_000);
        String topUp = jdbc.queryForObject("select id from payments where customer_user_id = ?", String.class,
                customer.user().id());
        String lastSecond = pay(chai, 10_000);
        String nextMidnight = pay(chai, 5_000);
        pay(books, 3_000);
        LocalDate start = today.minusDays(40);
        LocalDate end = today.minusDays(10);
        moveTo(topUp, start.atStartOfDay(INDIA).toInstant());
        moveTo(lastSecond, end.plusDays(1).atStartOfDay(INDIA).toInstant().minusSeconds(1));
        moveTo(nextMidnight, end.plusDays(1).atStartOfDay(INDIA).toInstant());

        List<String> first = rows(api.get(statement(start, end, "CSV"), token)
                .andReturn().getResponse().getContentAsByteArray());
        List<String> second = rows(api.get(statement(end.plusDays(1), today, "CSV"), token)
                .andReturn().getResponse().getContentAsByteArray());

        assertThat(first).extracting(row -> cells(row, 0, 1, 2, 5, 6, 7)).containsExactly(
                "Date|Time|Type|Money in (INR)|Money out (INR)|Balance (INR)",
                start + "||Opening balance|||0.00",
                start + "|00:00|Money added|1000.00||1000.00",
                end + "|23:59|Payment||100.00|900.00",
                end + "||Closing balance|1000.00|100.00|900.00");
        assertThat(second).extracting(row -> cells(row, 0, 1, 2, 7)).containsExactly(
                "Date|Time|Type|Balance (INR)",
                end.plusDays(1) + "||Opening balance|900.00",
                end.plusDays(1) + "|00:00|Payment|850.00",
                today + "|" + cells(second.get(3), 1) + "|Payment|820.00",
                today + "||Closing balance|820.00");

        api.get(history(start, end), token).andExpect(jsonPath("$.totalItems").value(2));
        api.get(history(end, end), token)
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(lastSecond));
        api.get(history(end.plusDays(1), end.plusDays(1)), token)
                .andExpect(jsonPath("$.items[0].id").value(nextMidnight));
        api.get(history(start.minusDays(1), start.minusDays(1)), token)
                .andExpect(jsonPath("$.totalItems").value(0));
        api.get(history(start, today), token).andExpect(jsonPath("$.totalItems").value(4));
    }

    private void moveTo(String paymentId, Instant at) {
        Timestamp time = Timestamp.from(at);
        transactions.executeWithoutResult(status -> {
            jdbc.execute("set local session_replication_role = replica");
            jdbc.update("update payments set created_at = ? where id = ?", time, UUID.fromString(paymentId));
            jdbc.update("update journal_entries set created_at = ? where reference = ?", time, "payment:" + paymentId);
            jdbc.update("update postings set created_at = ? where journal_id in "
                    + "(select id from journal_entries where reference = ?)", time, "payment:" + paymentId);
        });
    }

    private static String history(LocalDate from, LocalDate to) {
        return "/api/v1/payments?from=" + from + "&to=" + to;
    }

    private String pay(AuthResponse merchant, long amountPaise) throws Exception {
        var result = api.post("/api/v1/payments", token, Map.of("merchantId", merchant.user().merchantId(),
                "amountPaise", amountPaise, "pin", TestUsers.PIN));
        return api.json(result).path("id").asText();
    }

    private static String statement(LocalDate from, LocalDate to, String format) {
        return "/api/v1/wallet/statement?from=" + from + "&to=" + to + "&format=" + format;
    }

    private static List<String> rows(byte[] body) {
        String text = new String(body, StandardCharsets.UTF_8);
        assertThat(text).startsWith("﻿");
        return Arrays.asList(text.substring(1).split("\r\n"));
    }

    private static String cells(String row, int... columns) {
        String[] cells = row.split(",", -1);
        return String.join("|", Arrays.stream(columns).mapToObj(column -> cells[column]).toList());
    }
}
