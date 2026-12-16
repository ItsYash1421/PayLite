package com.genzpay.reconciliation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.genzpay.auth.api.AuthResponse;
import com.genzpay.payment.gateway.GatewayPayment;
import com.genzpay.payout.service.PayoutSettler;
import com.genzpay.reconciliation.service.ReconciliationScheduler;
import com.genzpay.support.GatewaySimulator;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.StreamSupport;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.support.TransactionTemplate;

@IntegrationTest
class ReconciliationIT {

    private static final String BASE = "/api/v1/admin/reconciliation";
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    @Autowired
    private TestApi api;

    @Autowired
    private TestUsers users;

    @Autowired
    private GatewaySimulator gateway;

    @Autowired
    private PayoutSettler settler;

    @Autowired
    private ReconciliationScheduler scheduler;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private NamedParameterJdbcTemplate named;

    private final List<UUID> unbalancedJournals = new ArrayList<>();

    private final List<String> payoutsMarkedPaid = new ArrayList<>();

    @Autowired
    private TransactionTemplate transactions;

    private String admin;
    private AuthResponse merchant;
    private AuthResponse customer;

    @BeforeEach
    void setUp() throws Exception {
        admin = users.platformAdmin().accessToken();
        merchant = users.merchant();
        customer = users.customer();
        gateway.fundWallet(customer.accessToken(), 100_000);
    }

    @Test
    void aCleanDayHasNoMismatches() throws Exception {
        LocalDate day = LocalDate.of(2001, 3, 1);
        String payment = pay(5_000);
        String refund = refund(payment, 1_000);
        String payout = payout(2_000);
        settler.settleDue();
        moveToDay(day, List.of(payment, latestTopUp()), List.of(refund), List.of(payout));

        JsonNode run = api.json(run(day).andExpect(status().isCreated())).get("run");
        assertThat(run.get("status").asText()).isEqualTo("COMPLETED");
        assertThat(run.get("trigger").asText()).isEqualTo("MANUAL");
        assertThat(run.get("mismatchCount").asInt()).isZero();
        assertThat(run.at("/checked/payments").asInt()).isEqualTo(2);
        assertThat(run.at("/checked/refunds").asInt()).isEqualTo(1);
        assertThat(run.at("/checked/payouts").asInt()).isEqualTo(1);
        assertThat(run.at("/checked/journals").asInt()).isEqualTo(5);
        assertThat(run.at("/checked/gatewayChecked").asInt()).isEqualTo(1);
    }

    @Test
    void topUpsTheSimulatedGatewayNoLongerRemembersAreSkipped() throws Exception {
        LocalDate day = LocalDate.of(2001, 3, 5);
        gateway.fundWallet(customer.accessToken(), 1_200);
        String forgotten = latestTopUp();
        jdbc.update("update payments set gateway_payment_id = 'pay_before_a_restart' where id = ?::uuid", forgotten);
        moveToDay(day, List.of(forgotten), List.of(), List.of());

        JsonNode detail = api.json(run(day).andExpect(status().isCreated()));
        JsonNode run = detail.get("run");
        assertThat(detail.get("mismatches")).isEmpty();
        assertThat(run.at("/checked/gatewayChecked").asInt()).isZero();
        assertThat(run.at("/checked/gatewaySkipped").asInt()).isEqualTo(1);
    }

    @Test
    void findsEachKindOfMismatch() throws Exception {
        LocalDate day = LocalDate.of(2001, 3, 2);
        String wrongAmount = pay(5_000);
        String failedButPosted = pay(3_000);
        String refunded = pay(4_000);
        String refund = refund(refunded, 1_000);
        String missingTopUp = latestTopUp();
        gateway.fundWallet(customer.accessToken(), 2_500);
        String shortTopUp = latestTopUp();
        String payout = payout(1_000);
        String noJournal = UUID.randomUUID().toString();
        String orphan = "payment:" + UUID.randomUUID();

        jdbc.update("update payments set amount_paise = 5100 where id = ?::uuid", wrongAmount);
        jdbc.update("update payments set status = 'FAILED' where id = ?::uuid", failedButPosted);
        jdbc.update("update payments set refunded_paise = 1500 where id = ?::uuid", refunded);
        jdbc.update("update payments set gateway_payment_id = 'pay_nobody_knows' where id = ?::uuid", missingTopUp);
        gateway.markUnknown("pay_nobody_knows");
        Map<String, Object> shortRow = jdbc.queryForMap(
                "select gateway_payment_id, gateway_order_id from payments where id = ?::uuid", shortTopUp);
        gateway.remember(new GatewayPayment((String) shortRow.get("gateway_payment_id"),
                (String) shortRow.get("gateway_order_id"), 2_400, GatewayPayment.CAPTURED));
        jdbc.update("update payouts set status = 'PAID', paid_at = now(), utr = 'UTR0001' where id = ?::uuid", payout);
        payoutsMarkedPaid.add(payout);
        jdbc.update("""
                insert into payments (id, kind, status, amount_paise, fee_paise, customer_user_id, merchant_id)
                values (?::uuid, 'MERCHANT_PAYMENT', 'SUCCEEDED', 700, 14, ?, ?)
                """, noJournal, customer.user().id(), merchant.user().merchantId());
        insertUnbalancedJournal(orphan);
        moveToDay(day, List.of(wrongAmount, failedButPosted, refunded, missingTopUp, shortTopUp, noJournal),
                List.of(refund), List.of(payout));

        JsonNode detail = api.json(run(day).andExpect(status().isCreated()));
        assertThat(detail.at("/run/status").asText()).isEqualTo("COMPLETED");
        List<JsonNode> found = StreamSupport.stream(detail.get("mismatches").spliterator(), false).toList();
        assertThat(found)
                .extracting(m -> m.get("kind").asText(), m -> m.get("reference").asText())
                .containsExactlyInAnyOrder(
                        tuple("AMOUNT_MISMATCH", "payment:" + wrongAmount),
                        tuple("UNEXPECTED_JOURNAL", "payment:" + failedButPosted),
                        tuple("REFUND_TOTAL_MISMATCH", "payment:" + refunded),
                        tuple("MISSING_JOURNAL", "payment:" + noJournal),
                        tuple("GATEWAY_MISSING", "payment:" + missingTopUp),
                        tuple("GATEWAY_AMOUNT_MISMATCH", "payment:" + shortTopUp),
                        tuple("MISSING_JOURNAL", "payout-settlement:" + payout),
                        tuple("ORPHAN_JOURNAL", orphan),
                        tuple("UNBALANCED_JOURNAL", orphan));
        JsonNode amount = found.stream().filter(m -> m.get("kind").asText().equals("AMOUNT_MISMATCH")).findFirst()
                .orElseThrow();
        assertThat(amount.get("expectedPaise").asLong()).isEqualTo(5_100);
        assertThat(amount.get("actualPaise").asLong()).isEqualTo(5_000);
        assertThat(detail.at("/run/mismatchCount").asInt()).isEqualTo(9);
        assertThat(detail.at("/run/openMismatches").asInt()).isEqualTo(9);
    }

    @Test
    void resolvingAMismatchKeepsItsHistory() throws Exception {
        LocalDate day = LocalDate.of(2001, 3, 3);
        String noJournal = UUID.randomUUID().toString();
        jdbc.update("""
                insert into payments (id, kind, status, amount_paise, fee_paise, customer_user_id, merchant_id)
                values (?::uuid, 'MERCHANT_PAYMENT', 'SUCCEEDED', 900, 18, ?, ?)
                """, noJournal, customer.user().id(), merchant.user().merchantId());
        moveToDay(day, List.of(noJournal), List.of(), List.of());
        JsonNode detail = api.json(run(day));
        String mismatchId = detail.at("/mismatches/0/id").asText();
        long openBefore = api.json(api.get(BASE + "/summary", admin)).get("openMismatches").asLong();

        api.post(BASE + "/mismatches/" + mismatchId + "/resolve", admin, Map.of("note", " "))
                .andExpect(status().isBadRequest());
        api.post(BASE + "/mismatches/" + mismatchId + "/resolve", admin,
                        Map.of("note", "Test row inserted by hand"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resolutionNote").value("Test row inserted by hand"))
                .andExpect(jsonPath("$.resolvedBy").value("Test Platform Admin"))
                .andExpect(jsonPath("$.resolvedAt").isNotEmpty());
        api.post(BASE + "/mismatches/" + mismatchId + "/resolve", admin, Map.of("note", "Again"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_MISMATCH_STATE"));

        api.get(BASE + "/summary", admin).andExpect(jsonPath("$.openMismatches").value(openBefore - 1));
        api.get(BASE + "/runs/" + detail.at("/run/id").asText(), admin)
                .andExpect(jsonPath("$.run.mismatchCount").value(1))
                .andExpect(jsonPath("$.run.openMismatches").value(0))
                .andExpect(jsonPath("$.mismatches[0].resolutionNote").value("Test row inserted by hand"));
    }

    @Test
    void runsDefaultToYesterdayAndOnlyAdminsCanStartThem() throws Exception {
        LocalDate yesterday = LocalDate.now(INDIA).minusDays(1);
        api.post(BASE + "/runs", admin, Map.of())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.run.day").value(yesterday.toString()));
        run(LocalDate.now(INDIA).plusDays(1)).andExpect(status().isBadRequest());
        api.post(BASE + "/runs", merchant.accessToken(), Map.of()).andExpect(status().isForbidden());
        api.get(BASE + "/runs", customer.accessToken()).andExpect(status().isForbidden());
        api.get(BASE + "/runs", admin).andExpect(jsonPath("$.items[0].day").value(yesterday.toString()));
    }

    @Test
    void theNightlyJobChecksYesterday() throws Exception {
        scheduler.reconcileYesterday();
        api.get(BASE + "/summary", admin)
                .andExpect(jsonPath("$.lastRun.day").value(LocalDate.now(INDIA).minusDays(1).toString()))
                .andExpect(jsonPath("$.lastRun.trigger").value("SCHEDULED"))
                .andExpect(jsonPath("$.lastRun.status").value("COMPLETED"));
    }

    @Test
    void oneRunPerDayAtATime() throws Exception {
        LocalDate day = LocalDate.of(2001, 3, 4);
        jdbc.update("""
                insert into reconciliation_runs (id, day, status, trigger_source, started_at)
                values (?, ?, 'RUNNING', 'SCHEDULED', now())
                """, UUID.randomUUID(), day);
        run(day).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("RECONCILIATION_RUNNING"));
    }

    private ResultActions run(LocalDate day) throws Exception {
        return api.post(BASE + "/runs", admin, Map.of("day", day.toString()));
    }

    private String pay(long amountPaise) throws Exception {
        return api.json(api.post("/api/v1/payments", customer.accessToken(), Map.of("merchantId",
                merchant.user().merchantId(), "amountPaise", amountPaise, "pin", TestUsers.PIN))
                .andExpect(status().isCreated())).get("id").asText();
    }

    private String refund(String paymentId, long amountPaise) throws Exception {
        return api.json(api.post("/api/v1/merchant/payments/" + paymentId + "/refunds", merchant.accessToken(),
                Map.of("amountPaise", amountPaise, "reason", "Order cancelled")).andExpect(status().isCreated()))
                .get("id").asText();
    }

    private String payout(long amountPaise) throws Exception {
        return api.json(api.post("/api/v1/merchant/payouts", merchant.accessToken(),
                Map.of("amountPaise", amountPaise)).andExpect(status().isCreated())).get("id").asText();
    }

    private String latestTopUp() {
        return jdbc.queryForObject("""
                select id::text from payments where customer_user_id = ? and kind = 'WALLET_TOP_UP'
                order by created_at desc limit 1
                """, String.class, customer.user().id());
    }

    @AfterEach
    void settlePayoutsMarkedPaidByHand() {
        payoutsMarkedPaid.forEach(id -> jdbc.update(
                "update payouts set status = 'PROCESSING', paid_at = null, utr = null where id = ?::uuid", id));
        if (!payoutsMarkedPaid.isEmpty()) {
            settler.settleDue();
        }
        payoutsMarkedPaid.clear();
    }

    @AfterEach
    void removeUnbalancedJournals() {
        if (unbalancedJournals.isEmpty()) {
            return;
        }
        transactions.executeWithoutResult(status -> {
            jdbc.execute("set local session_replication_role = replica");
            MapSqlParameterSource ids = new MapSqlParameterSource("ids", unbalancedJournals);
            named.update("delete from postings where journal_id in (:ids)", ids);
            named.update("delete from journal_entries where id in (:ids)", ids);
        });
        unbalancedJournals.clear();
    }

    private void insertUnbalancedJournal(String reference) {
        UUID account = jdbc.queryForObject("select id from accounts limit 1", UUID.class);
        UUID journal = UUID.randomUUID();
        unbalancedJournals.add(journal);
        transactions.executeWithoutResult(status -> {
            jdbc.execute("set local session_replication_role = replica");
            jdbc.update("insert into journal_entries (id, type, reference) values (?, 'WALLET_PAYMENT', ?)",
                    journal, reference);
            jdbc.update("insert into postings (id, journal_id, account_id, amount_paise) values (?, ?, ?, 500)",
                    UUID.randomUUID(), journal, account);
        });
        moveJournals(List.of(reference), LocalDate.of(2001, 3, 2));
    }

    private void moveToDay(LocalDate day, List<String> payments, List<String> refunds, List<String> payouts) {
        Timestamp at = Timestamp.from(day.atTime(LocalTime.NOON).atZone(INDIA).toInstant());
        List<String> references = new ArrayList<>();
        payments.forEach(id -> references.add("payment:" + id));
        refunds.forEach(id -> references.add("refund:" + id));
        payouts.forEach(id -> {
            references.add("payout:" + id);
            references.add("payout-settlement:" + id);
        });
        transactions.executeWithoutResult(status -> {
            for (Map.Entry<String, List<String>> table : Map.of("payments", payments, "refunds", refunds,
                    "payouts", payouts).entrySet()) {
                if (!table.getValue().isEmpty()) {
                    named.update("update " + table.getKey() + " set created_at = :at where id in (:ids)",
                            new MapSqlParameterSource("at", at).addValue("ids", uuids(table.getValue())));
                }
            }
        });
        moveJournals(references, day);
    }

    private void moveJournals(List<String> references, LocalDate day) {
        Timestamp at = Timestamp.from(day.atTime(LocalTime.NOON).atZone(INDIA).toInstant());
        transactions.executeWithoutResult(status -> {
            jdbc.execute("set local session_replication_role = replica");
            named.update("update journal_entries set created_at = :at where reference in (:refs)",
                    new MapSqlParameterSource("at", at).addValue("refs", references));
        });
    }

    private static List<UUID> uuids(List<String> ids) {
        return ids.stream().map(UUID::fromString).toList();
    }
}
