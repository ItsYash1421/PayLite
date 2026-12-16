package com.genzpay.reward.service;

import com.genzpay.common.pagination.PageResponse;
import com.genzpay.reward.api.RewardCardResponse;
import com.genzpay.reward.domain.RewardCardStatus;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class RewardCardReader {

    private static final String CARDS_SQL = """
            select c.id, c.status, c.coins, c.payment_id, c.created_at, c.revealed_at,
                   p.amount_paise, m.name as merchant_name
            from reward_cards c
            join payments p on p.id = c.payment_id
            left join merchants m on m.id = p.merchant_id
            where c.user_id = :userId and c.status <> 'VOID'
            order by case when c.status = 'LOCKED' then 0 else 1 end, c.created_at desc
            limit :limit offset :offset
            """;

    private static final String COUNT_SQL = """
            select count(*) from reward_cards where user_id = :userId and status <> 'VOID'
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public RewardCardReader(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public PageResponse<RewardCardResponse> page(UUID userId, int page, int size) {
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("limit", size)
                .addValue("offset", (long) page * size);
        List<RewardCardResponse> items = jdbc.query(CARDS_SQL, params, (row, index) -> map(row));
        Long total = jdbc.queryForObject(COUNT_SQL, params, Long.class);
        long totalItems = total == null ? 0 : total;
        int totalPages = (int) ((totalItems + size - 1) / size);
        return new PageResponse<>(items, page, size, totalItems, totalPages);
    }

    public RewardCardResponse one(UUID userId, UUID cardId) {
        String sql = CARDS_SQL.replace("where c.user_id = :userId", "where c.user_id = :userId and c.id = :cardId");
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("cardId", cardId)
                .addValue("limit", 1)
                .addValue("offset", 0);
        return jdbc.query(sql, params, (row, index) -> map(row)).get(0);
    }

    private static RewardCardResponse map(ResultSet row) throws SQLException {
        RewardCardStatus status = RewardCardStatus.valueOf(row.getString("status"));
        return new RewardCardResponse(
                row.getObject("id", UUID.class),
                status,
                status == RewardCardStatus.REVEALED ? row.getInt("coins") : null,
                row.getObject("payment_id", UUID.class),
                row.getLong("amount_paise"),
                row.getString("merchant_name"),
                instant(row.getTimestamp("created_at")),
                instant(row.getTimestamp("revealed_at")));
    }

    private static Instant instant(Timestamp timestamp) {
        return timestamp == null ? null : timestamp.toInstant();
    }
}
