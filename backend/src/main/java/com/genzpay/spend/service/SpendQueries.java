package com.genzpay.spend.service;

final class SpendQueries {

    static final String SPENT = """
            p.customer_user_id = :userId
            and p.kind = 'MERCHANT_PAYMENT'
            and p.status in ('SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED')
            and p.created_at >= :since and p.created_at < :until
            """;

    static final String BUCKETS = """
            select (date_trunc(:unit, p.created_at at time zone :zone))::date as bucket,
                   sum(p.amount_paise - p.refunded_paise) as total_paise,
                   count(*) as payment_count
            from payments p
            where %s
            group by 1
            """.formatted(SPENT);

    static final String TOTAL = """
            select coalesce(sum(p.amount_paise - p.refunded_paise), 0) from payments p where %s
            """.formatted(SPENT);

    static final String CATEGORIES = """
            select coalesce(k.category, 'OTHER') as category,
                   sum(p.amount_paise - p.refunded_paise) as total_paise,
                   count(*) as payment_count
            from payments p
            left join merchant_kyc k on k.merchant_id = p.merchant_id
            where %s
            group by 1
            having sum(p.amount_paise - p.refunded_paise) > 0
            order by total_paise desc
            """.formatted(SPENT);

    static final String TOP_SHOPS = """
            select m.id as merchant_id, m.name,
                   sum(p.amount_paise - p.refunded_paise) as total_paise,
                   count(*) as payment_count
            from payments p
            join merchants m on m.id = p.merchant_id
            where %s
            group by m.id, m.name
            having sum(p.amount_paise - p.refunded_paise) > 0
            order by total_paise desc, payment_count desc
            limit :shops
            """.formatted(SPENT);

    static final String PAYEES = """
            select m.id as merchant_id, m.name, m.handle,
                   count(*) as times_paid,
                   (array_agg(p.amount_paise order by p.created_at desc))[1] as last_amount_paise,
                   max(p.created_at) as last_paid_at
            from payments p
            join merchants m on m.id = p.merchant_id
            where p.customer_user_id = :userId
              and p.kind = 'MERCHANT_PAYMENT'
              and p.status in ('SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED')
              and m.status = 'ACTIVE'
            group by m.id, m.name, m.handle
            order by last_paid_at desc
            limit :limit
            """;

    private SpendQueries() {
    }
}
