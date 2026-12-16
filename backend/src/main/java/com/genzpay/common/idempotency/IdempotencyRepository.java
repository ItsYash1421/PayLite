package com.genzpay.common.idempotency;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class IdempotencyRepository {

    private final JdbcTemplate jdbc;

    public IdempotencyRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean tryClaim(String owner, String key, String requestHash, Instant now, Instant expiresAt,
            Instant inProgressCutoff) {
        int claimed = jdbc.update("""
                insert into idempotency_keys (owner, idempotency_key, request_hash, status, created_at, expires_at)
                values (?, ?, ?, ?, ?, ?)
                on conflict (owner, idempotency_key) do update
                set request_hash = excluded.request_hash, status = excluded.status,
                    created_at = excluded.created_at, expires_at = excluded.expires_at,
                    response_status = null, response_content_type = null, response_body = null
                where idempotency_keys.expires_at < excluded.created_at
                   or (idempotency_keys.status = excluded.status and idempotency_keys.created_at < ?)
                """, owner, key, requestHash, IdempotencyStatus.IN_PROGRESS.name(), Timestamp.from(now),
                Timestamp.from(expiresAt), Timestamp.from(inProgressCutoff));
        return claimed == 1;
    }

    public Optional<IdempotencyRecord> find(String owner, String key) {
        return jdbc.query("""
                select request_hash, status, response_status, response_content_type, response_body
                from idempotency_keys where owner = ? and idempotency_key = ?
                """, (rs, row) -> new IdempotencyRecord(
                rs.getString("request_hash"),
                IdempotencyStatus.valueOf(rs.getString("status")),
                new StoredResponse(rs.getInt("response_status"), rs.getString("response_content_type"),
                        rs.getBytes("response_body"))), owner, key).stream().findFirst();
    }

    public void complete(String owner, String key, StoredResponse response) {
        jdbc.update("""
                update idempotency_keys
                set status = ?, response_status = ?, response_content_type = ?, response_body = ?
                where owner = ? and idempotency_key = ?
                """, IdempotencyStatus.COMPLETED.name(), response.status(), response.contentType(), response.body(),
                owner, key);
    }

    public void release(String owner, String key) {
        jdbc.update("delete from idempotency_keys where owner = ? and idempotency_key = ? and status = ?",
                owner, key, IdempotencyStatus.IN_PROGRESS.name());
    }
}
