package com.genzpay.payment.service;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.payment.api.DailyVolumeResponse;
import com.genzpay.payment.api.MerchantOverviewResponse;
import com.genzpay.payment.domain.PaymentStatus;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class MerchantOverviewService {

    private static final List<String> CAPTURED = Stream.of(PaymentStatus.SUCCEEDED,
            PaymentStatus.PARTIALLY_REFUNDED, PaymentStatus.REFUNDED).map(Enum::name).toList();

    private static final String DAILY_SQL = """
            select (created_at at time zone :zone)::date as day,
                   count(*) as captured_count,
                   coalesce(sum(amount_paise), 0) as volume_paise
            from payments
            where merchant_id = :merchantId and status in (:captured) and created_at >= :since
            group by 1
            """;

    private static final String TOTALS_SQL = """
            select count(*) filter (where status in (:captured)) as captured_count,
                   count(*) filter (where status = 'FAILED') as failed_count,
                   coalesce(sum(fee_paise - fee_refunded_paise) filter (where status in (:captured)), 0) as fees_paise
            from payments
            where merchant_id = :merchantId and created_at >= :since
            """;

    private static final String REFUNDED_SQL = """
            select coalesce(sum(r.amount_paise), 0)
            from refunds r join payments p on p.id = r.payment_id
            where p.merchant_id = :merchantId and r.created_at >= :since
            """;

    private final NamedParameterJdbcTemplate jdbc;
    private final MerchantDashboardProperties properties;
    private final Clock clock;

    public MerchantOverviewService(NamedParameterJdbcTemplate jdbc, MerchantDashboardProperties properties,
            Clock clock) {
        this.jdbc = jdbc;
        this.properties = properties;
        this.clock = clock;
    }

    public MerchantOverviewResponse overview(UUID merchantId, int days) {
        if (days < 1 || days > properties.maxOverviewDays()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    "days must be between 1 and " + properties.maxOverviewDays());
        }
        ZoneId zone = properties.timezone();
        LocalDate to = LocalDate.now(clock.withZone(zone));
        LocalDate from = to.minusDays(days - 1L);
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("merchantId", merchantId)
                .addValue("captured", CAPTURED)
                .addValue("zone", zone.getId())
                .addValue("since", Timestamp.from(from.atStartOfDay(zone).toInstant()));

        List<DailyVolumeResponse> daily = dailySeries(params, from, to);
        long volume = daily.stream().mapToLong(DailyVolumeResponse::volumePaise).sum();
        Map<String, Object> totals = jdbc.queryForMap(TOTALS_SQL, params);
        long captured = ((Number) totals.get("captured_count")).longValue();
        long failed = ((Number) totals.get("failed_count")).longValue();
        long fees = ((Number) totals.get("fees_paise")).longValue();
        long refunded = jdbc.queryForObject(REFUNDED_SQL, params, Long.class);
        Double successRate = captured + failed == 0 ? null : (double) captured / (captured + failed);
        return new MerchantOverviewResponse(zone.getId(), from, to, volume, captured, failed, successRate,
                refunded, fees, volume - refunded - fees, daily);
    }

    private List<DailyVolumeResponse> dailySeries(MapSqlParameterSource params, LocalDate from, LocalDate to) {
        Map<LocalDate, DailyVolumeResponse> byDay = new HashMap<>();
        jdbc.query(DAILY_SQL, params, row -> {
            LocalDate day = row.getObject("day", LocalDate.class);
            byDay.put(day, new DailyVolumeResponse(day, row.getLong("volume_paise"), row.getLong("captured_count")));
        });
        return from.datesUntil(to.plusDays(1))
                .map(day -> byDay.getOrDefault(day, new DailyVolumeResponse(day, 0, 0)))
                .toList();
    }
}
