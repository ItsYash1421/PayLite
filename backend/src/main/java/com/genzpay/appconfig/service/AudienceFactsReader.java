package com.genzpay.appconfig.service;

import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class AudienceFactsReader {

    private static final String HAS_PAYMENTS_SQL = """
            select exists (
                select 1 from payments
                where customer_user_id = :userId
                  and kind = 'MERCHANT_PAYMENT'
                  and status in ('SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'))
            """;

    private static final String COINS_SQL = """
            select coalesce(-sum(p.amount_paise), 0)
            from postings p
            join accounts a on a.id = p.account_id
            where a.owner_user_id = :userId and a.type = 'CUSTOMER_COINS'
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public AudienceFactsReader(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public AudienceFacts read(UUID userId) {
        Map<String, UUID> params = Map.of("userId", userId);
        Boolean hasPayments = jdbc.queryForObject(HAS_PAYMENTS_SQL, params, Boolean.class);
        Long coins = jdbc.queryForObject(COINS_SQL, params, Long.class);
        return new AudienceFacts(Boolean.TRUE.equals(hasPayments), coins == null ? 0 : coins);
    }
}
