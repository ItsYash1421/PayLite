package com.genzpay.spend.service;

import com.genzpay.appconfig.domain.FeatureFlagKey;
import com.genzpay.appconfig.service.FeatureFlagService;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import com.genzpay.common.time.DayRange;
import com.genzpay.payment.service.MerchantDashboardProperties;
import com.genzpay.spend.api.PayeeResponse;
import com.genzpay.spend.api.SpendBucketResponse;
import com.genzpay.spend.api.SpendCategoryResponse;
import com.genzpay.spend.api.SpendShopResponse;
import com.genzpay.spend.api.SpendsResponse;
import com.genzpay.spend.domain.SpendPeriod;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class SpendService {

    public static final int TOP_SHOPS = 5;
    public static final int MAX_PAYEES = 12;
    public static final int DAILY_BUCKET_DAYS = 31;
    public static final int WEEKLY_BUCKET_DAYS = 92;

    private final NamedParameterJdbcTemplate jdbc;
    private final FeatureFlagService flags;
    private final ZoneId zone;
    private final Clock clock;

    public SpendService(NamedParameterJdbcTemplate jdbc, FeatureFlagService flags,
            MerchantDashboardProperties dashboard, Clock clock) {
        this.jdbc = jdbc;
        this.flags = flags;
        this.zone = dashboard.timezone();
        this.clock = clock;
    }

    public SpendsResponse spends(UUID userId, SpendPeriod period) {
        if (period == SpendPeriod.CUSTOM) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Give from and to dates for custom spends");
        }
        LocalDate today = LocalDate.now(clock.withZone(zone));
        LocalDate from = period.firstBucket(today);
        return spends(userId, period, new DayRange(from, today), period.bucketUnit(), period.previousStart(from));
    }

    public SpendsResponse spends(UUID userId, DayRange range) {
        long days = ChronoUnit.DAYS.between(range.from(), range.to()) + 1;
        String unit = days <= DAILY_BUCKET_DAYS ? "day" : days <= WEEKLY_BUCKET_DAYS ? "week" : "month";
        return spends(userId, SpendPeriod.CUSTOM, range, unit, range.from().minusDays(days));
    }

    private SpendsResponse spends(UUID userId, SpendPeriod period, DayRange range, String unit,
            LocalDate previousStart) {
        flags.require(FeatureFlagKey.SPENDS);
        LocalDate until = range.to().plusDays(1);
        MapSqlParameterSource current = window(userId, range.from(), until)
                .addValue("unit", unit)
                .addValue("zone", zone.getId())
                .addValue("shops", TOP_SHOPS);

        List<SpendBucketResponse> buckets = buckets(current, unit, range);
        long total = buckets.stream().mapToLong(SpendBucketResponse::totalPaise).sum();
        long count = buckets.stream().mapToLong(SpendBucketResponse::count).sum();
        Long previous = jdbc.queryForObject(SpendQueries.TOTAL, window(userId, previousStart, range.from()),
                Long.class);
        List<SpendCategoryResponse> categories = jdbc.query(SpendQueries.CATEGORIES, current,
                (row, index) -> new SpendCategoryResponse(row.getString("category"), row.getLong("total_paise"),
                        row.getLong("payment_count")));
        List<SpendShopResponse> shops = jdbc.query(SpendQueries.TOP_SHOPS, current,
                (row, index) -> new SpendShopResponse(row.getObject("merchant_id", UUID.class), row.getString("name"),
                        row.getLong("total_paise"), row.getLong("payment_count")));
        return new SpendsResponse(period, unit.toUpperCase(Locale.ROOT), zone.getId(), range.from(), range.to(), total,
                Money.ofPaise(total).display(), count, previous == null ? 0 : previous, buckets, categories, shops);
    }

    public List<PayeeResponse> payees(UUID userId, int limit) {
        flags.require(FeatureFlagKey.PAY_AGAIN);
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("limit", Math.min(Math.max(limit, 1), MAX_PAYEES));
        return jdbc.query(SpendQueries.PAYEES, params, (row, index) -> new PayeeResponse(
                row.getObject("merchant_id", UUID.class),
                row.getString("name"),
                row.getString("handle"),
                row.getLong("times_paid"),
                row.getLong("last_amount_paise"),
                row.getTimestamp("last_paid_at").toInstant()));
    }

    private MapSqlParameterSource window(UUID userId, LocalDate from, LocalDate until) {
        return new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("since", Timestamp.from(from.atStartOfDay(zone).toInstant()))
                .addValue("until", Timestamp.from(until.atStartOfDay(zone).toInstant()));
    }

    private List<SpendBucketResponse> buckets(MapSqlParameterSource params, String unit, DayRange range) {
        Map<LocalDate, SpendBucketResponse> found = new HashMap<>();
        jdbc.query(SpendQueries.BUCKETS, params, row -> {
            LocalDate bucket = row.getObject("bucket", LocalDate.class);
            found.put(bucket, new SpendBucketResponse(bucket, row.getLong("total_paise"), row.getLong("payment_count")));
        });
        List<SpendBucketResponse> series = new ArrayList<>();
        LocalDate bucket = switch (unit) {
            case "month" -> range.from().withDayOfMonth(1);
            case "week" -> range.from().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            default -> range.from();
        };
        while (!bucket.isAfter(range.to())) {
            series.add(found.getOrDefault(bucket, new SpendBucketResponse(bucket, 0, 0)));
            bucket = switch (unit) {
                case "month" -> bucket.plusMonths(1);
                case "week" -> bucket.plusWeeks(1);
                default -> bucket.plusDays(1);
            };
        }
        return series;
    }
}
