package com.genzpay.webhook.repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class DeliveryClaims {

    private static final String CLAIM_DUE = """
            update webhook_deliveries
            set next_attempt_at = :leaseUntil, version = version + 1
            where id in (
                select id from webhook_deliveries
                where status in ('PENDING', 'RETRYING') and next_attempt_at <= :now
                order by next_attempt_at
                limit :batch
                for update skip locked)
            returning id
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public DeliveryClaims(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<UUID> claimDue(Instant now, Instant leaseUntil, int batch) {
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("now", Timestamp.from(now))
                .addValue("leaseUntil", Timestamp.from(leaseUntil))
                .addValue("batch", batch);
        return jdbc.query(CLAIM_DUE, params, (row, index) -> row.getObject("id", UUID.class));
    }
}
