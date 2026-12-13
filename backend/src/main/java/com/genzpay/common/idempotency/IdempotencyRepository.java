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

    public boolean tryClaim(String owner, String key, String requestHash, Instant now, Instant expiresAt) {
        int inserted = jdbc.update("""
                insert into idempotency_keys (owner, idempotency_key, request_hash, status, created_at, expires_at)
                values (?, ?, ?, ?, ?, ?)
                on conflict (owner, idempotency_key) do nothing
                """, owner, key, requestHash, IdempotencyStatus.IN_PROGRESS.name(), Timestamp.from(now),
                Timestamp.from(expiresAt));
        return inserted == 1;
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

    public void deleteStale(String owner, String key, Instant now, Instant inProgressCutoff) {
        jdbc.update("""
                delete from idempotency_keys
                where owner = ? and idempotency_key = ?
                  and (expires_at < ? or (status = ? and created_at < ?))
                """, owner, key, Timestamp.from(now), IdempotencyStatus.IN_PROGRESS.name(),
                Timestamp.from(inProgressCutoff));
    }
}
