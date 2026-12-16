package com.genzpay.statement.service;

import com.genzpay.account.domain.Account;
import com.genzpay.account.service.AccountService;
import com.genzpay.auth.domain.User;
import com.genzpay.auth.repository.UserRepository;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.time.DayRange;
import com.genzpay.ledger.domain.JournalType;
import com.genzpay.payment.service.MerchantDashboardProperties;
import com.genzpay.statement.domain.StatementEntryKind;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StatementService {

    private static final int SHORT_REFERENCE = 8;

    private final NamedParameterJdbcTemplate jdbc;
    private final AccountService accounts;
    private final UserRepository users;
    private final ZoneId zone;
    private final Clock clock;

    public StatementService(NamedParameterJdbcTemplate jdbc, AccountService accounts, UserRepository users,
            MerchantDashboardProperties dashboard, Clock clock) {
        this.jdbc = jdbc;
        this.accounts = accounts;
        this.users = users;
        this.zone = dashboard.timezone();
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Statement statement(UUID userId, DayRange range) {
        User user = users.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "User not found"));
        Account wallet = accounts.walletOf(userId);
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("accountId", wallet.getId())
                .addValue("start", Timestamp.from(range.start(zone)))
                .addValue("end", Timestamp.from(range.end(zone)));
        Long before = jdbc.queryForObject(StatementQueries.SUM_BEFORE, params, Long.class);
        long opening = wallet.getType().balanceFromSignedPaise(before == null ? 0 : before);
        List<StatementLine> lines = new ArrayList<>();
        long balance = opening;
        long moneyIn = 0;
        long moneyOut = 0;
        for (var row : jdbc.queryForList(StatementQueries.ENTRIES, params)) {
            long change = wallet.getType().balanceFromSignedPaise(((Number) row.get("amount_paise")).longValue());
            balance += change;
            long credit = Math.max(change, 0);
            long debit = Math.max(-change, 0);
            moneyIn += credit;
            moneyOut += debit;
            lines.add(new StatementLine(
                    ((Timestamp) row.get("created_at")).toInstant(),
                    StatementEntryKind.of(JournalType.valueOf((String) row.get("type"))),
                    (String) row.get("counterparty"),
                    shortReference(row.get("payment_id"), (String) row.get("reference")),
                    credit,
                    debit,
                    balance));
        }
        return new Statement(user.getFullName(), user.getEmail(), shortId(wallet.getId().toString()), range, zone,
                clock.instant(), opening, moneyIn, moneyOut, balance, lines);
    }

    private static String shortReference(Object paymentId, String journalReference) {
        if (paymentId != null) {
            return shortId(paymentId.toString());
        }
        int colon = journalReference.indexOf(':');
        return shortId(colon < 0 ? journalReference : journalReference.substring(colon + 1));
    }

    private static String shortId(String id) {
        return id.length() <= SHORT_REFERENCE ? id : id.substring(0, SHORT_REFERENCE);
    }
}
