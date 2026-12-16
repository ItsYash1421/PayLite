package com.genzpay.reconciliation.service;

import com.genzpay.common.error.ApiException;
import com.genzpay.payment.gateway.GatewayPayment;
import com.genzpay.payment.gateway.PaymentGateway;
import com.genzpay.payment.service.MerchantDashboardProperties;
import com.genzpay.reconciliation.domain.CheckCounts;
import com.genzpay.reconciliation.domain.Finding;
import com.genzpay.reconciliation.domain.MismatchKind;
import com.genzpay.reconciliation.domain.ReferenceType;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class ReconciliationChecks {

    private static final Set<String> SETTLED = Set.of("SUCCEEDED", "PARTIALLY_REFUNDED", "REFUNDED");
    private static final String TOP_UP = "WALLET_TOP_UP";

    private final NamedParameterJdbcTemplate jdbc;
    private final PaymentGateway gateway;
    private final ZoneId zone;

    public ReconciliationChecks(NamedParameterJdbcTemplate jdbc, PaymentGateway gateway,
            MerchantDashboardProperties dashboard) {
        this.jdbc = jdbc;
        this.gateway = gateway;
        this.zone = dashboard.timezone();
    }

    public record Result(CheckCounts counts, List<Finding> findings) {
    }

    private record PaymentRow(UUID id, String kind, String status, long amount, String gatewayName,
            String gatewayPaymentId, UUID journalId, Long gross) {
    }

    public Result check(LocalDate day) {
        MapSqlParameterSource window = new MapSqlParameterSource()
                .addValue("since", Timestamp.from(day.atStartOfDay(zone).toInstant()))
                .addValue("until", Timestamp.from(day.plusDays(1).atStartOfDay(zone).toInstant()));
        List<Finding> findings = new ArrayList<>();

        List<PaymentRow> payments = jdbc.query(ReconciliationQueries.PAYMENTS, window, (row, index) -> new PaymentRow(
                uuid(row, "id"), row.getString("kind"), row.getString("status"), row.getLong("amount_paise"),
                row.getString("gateway"), row.getString("gateway_payment_id"), uuid(row, "journal_id"),
                nullableLong(row, "gross")));
        payments.forEach(payment -> checkJournal(findings, ReferenceType.PAYMENT, payment.id(), "payment:",
                SETTLED.contains(payment.status()), payment.amount(), payment.journalId(), payment.gross(),
                "Payment is " + payment.status()));

        int refunds = jdbc.query(ReconciliationQueries.REFUNDS, window, (row, index) -> {
            checkJournal(findings, ReferenceType.REFUND, uuid(row, "id"), "refund:", true, row.getLong("amount_paise"),
                    uuid(row, "journal_id"), nullableLong(row, "gross"), "Refund");
            return 1;
        }).size();

        jdbc.query(ReconciliationQueries.REFUND_TOTALS, window, row -> {
            long recorded = row.getLong("refunded_paise");
            long summed = row.getLong("refunds_total");
            if (recorded != summed) {
                UUID paymentId = uuid(row, "id");
                findings.add(new Finding(MismatchKind.REFUND_TOTAL_MISMATCH, ReferenceType.PAYMENT, paymentId,
                        "payment:" + paymentId, summed, recorded,
                        "Payment says refunded " + recorded + " paise but its refunds add up to " + summed));
            }
        });

        int payouts = jdbc.query(ReconciliationQueries.PAYOUTS, window, (row, index) -> {
            UUID payoutId = uuid(row, "id");
            long amount = row.getLong("amount_paise");
            checkJournal(findings, ReferenceType.PAYOUT, payoutId, "payout:", true, amount, uuid(row, "journal_id"),
                    nullableLong(row, "gross"), "Payout");
            checkJournal(findings, ReferenceType.PAYOUT, payoutId, "payout-settlement:",
                    "PAID".equals(row.getString("status")), amount, uuid(row, "settlement_id"),
                    nullableLong(row, "settlement_gross"), "Payout is " + row.getString("status"));
            return 1;
        }).size();

        int journals = jdbc.query(ReconciliationQueries.JOURNALS, window, (row, index) -> {
            UUID journalId = uuid(row, "id");
            String reference = row.getString("reference");
            long net = row.getLong("net");
            if (net != 0 || row.getLong("lines") < 2) {
                findings.add(new Finding(MismatchKind.UNBALANCED_JOURNAL, ReferenceType.JOURNAL, journalId, reference,
                        0L, net, "Postings sum to " + net + " paise over " + row.getLong("lines") + " lines"));
            }
            if (!row.getBoolean("has_record")) {
                findings.add(new Finding(MismatchKind.ORPHAN_JOURNAL, ReferenceType.JOURNAL, journalId, reference,
                        null, null, "Journal points to a record that does not exist"));
            }
            return 1;
        }).size();

        int gatewayChecked = 0;
        int gatewaySkipped = 0;
        for (PaymentRow payment : payments) {
            if (!TOP_UP.equals(payment.kind()) || !SETTLED.contains(payment.status())) {
                continue;
            }
            if (!gateway.name().equals(payment.gatewayName()) || payment.gatewayPaymentId() == null
                    || !gateway.canLookUp(payment.gatewayPaymentId())) {
                gatewaySkipped++;
                continue;
            }
            gatewayChecked++;
            checkGateway(findings, payment);
        }
        return new Result(new CheckCounts(payments.size(), refunds, payouts, journals, gatewayChecked,
                gatewaySkipped), findings);
    }

    private void checkJournal(List<Finding> findings, ReferenceType type, UUID id, String prefix, boolean expected,
            long amount, UUID journalId, Long gross, String state) {
        String reference = prefix + id;
        if (expected && journalId == null) {
            findings.add(new Finding(MismatchKind.MISSING_JOURNAL, type, id, reference, amount, null,
                    state + " but the ledger has no journal " + reference));
        } else if (!expected && journalId != null) {
            findings.add(new Finding(MismatchKind.UNEXPECTED_JOURNAL, type, id, reference, null, gross,
                    state + " yet the ledger moved money for it"));
        } else if (expected && gross != amount) {
            findings.add(new Finding(MismatchKind.AMOUNT_MISMATCH, type, id, reference, amount, gross,
                    "Ledger moved " + gross + " paise for " + amount));
        }
    }

    private void checkGateway(List<Finding> findings, PaymentRow payment) {
        String reference = "payment:" + payment.id();
        Optional<GatewayPayment> found;
        try {
            found = gateway.fetchPayment(payment.gatewayPaymentId());
        } catch (ApiException ex) {
            findings.add(new Finding(MismatchKind.GATEWAY_UNCHECKED, ReferenceType.PAYMENT, payment.id(), reference,
                    payment.amount(), null, "Gateway did not answer for " + payment.gatewayPaymentId()));
            return;
        }
        if (found.isEmpty()) {
            findings.add(new Finding(MismatchKind.GATEWAY_MISSING, ReferenceType.PAYMENT, payment.id(), reference,
                    payment.amount(), null, "Gateway has no payment " + payment.gatewayPaymentId()));
        } else if (!found.get().isCaptured()) {
            findings.add(new Finding(MismatchKind.GATEWAY_STATUS_MISMATCH, ReferenceType.PAYMENT, payment.id(),
                    reference, payment.amount(), found.get().amountPaise(),
                    "Gateway says " + found.get().status() + " for " + payment.gatewayPaymentId()));
        } else if (found.get().amountPaise() != payment.amount()) {
            findings.add(new Finding(MismatchKind.GATEWAY_AMOUNT_MISMATCH, ReferenceType.PAYMENT, payment.id(),
                    reference, payment.amount(), found.get().amountPaise(),
                    "Gateway captured " + found.get().amountPaise() + " paise for " + payment.amount()));
        }
    }

    private static UUID uuid(ResultSet row, String column) throws SQLException {
        return row.getObject(column, UUID.class);
    }

    private static Long nullableLong(ResultSet row, String column) throws SQLException {
        long value = row.getLong(column);
        return row.wasNull() ? null : value;
    }
}
