package com.genzpay.statement.service;

final class StatementQueries {

    static final String SUM_BEFORE = """
            select coalesce(sum(p.amount_paise), 0)
            from postings p
            where p.account_id = :accountId and p.created_at < :start
            """;

    static final String ENTRIES = """
            select j.type, j.reference, p.amount_paise, p.created_at,
                   coalesce(pay.id, refunded.id) as payment_id,
                   coalesce(shop.name, refunded_shop.name) as counterparty
            from postings p
            join journal_entries j on j.id = p.journal_id
            left join payments pay on pay.id = case
                   when j.reference like 'payment:%' then cast(substring(j.reference from 9) as uuid) end
            left join merchants shop on shop.id = pay.merchant_id
            left join refunds r on r.id = case
                   when j.reference like 'refund:%' then cast(substring(j.reference from 8) as uuid) end
            left join payments refunded on refunded.id = r.payment_id
            left join merchants refunded_shop on refunded_shop.id = refunded.merchant_id
            where p.account_id = :accountId and p.created_at >= :start and p.created_at < :end
            order by p.created_at, p.id
            """;

    private StatementQueries() {
    }
}
