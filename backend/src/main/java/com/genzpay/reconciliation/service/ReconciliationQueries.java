package com.genzpay.reconciliation.service;

final class ReconciliationQueries {

    private static final String JOURNAL_FOR = """
            left join lateral (
                select je.id as journal_id,
                       (select coalesce(sum(po.amount_paise), 0) from postings po
                        where po.journal_id = je.id and po.amount_paise > 0) as gross
                from journal_entries je
                where je.reference = '%s:' || %s.id) %s on true
            """;

    static final String PAYMENTS = """
            select p.id, p.kind, p.status, p.amount_paise, p.gateway, p.gateway_payment_id, j.journal_id, j.gross
            from payments p
            %s
            where p.created_at >= :since and p.created_at < :until
            """.formatted(JOURNAL_FOR.formatted("payment", "p", "j"));

    static final String REFUNDS = """
            select r.id, r.amount_paise, j.journal_id, j.gross
            from refunds r
            %s
            where r.created_at >= :since and r.created_at < :until
            """.formatted(JOURNAL_FOR.formatted("refund", "r", "j"));

    static final String REFUND_TOTALS = """
            select p.id, p.refunded_paise, sum(r.amount_paise) as refunds_total
            from payments p
            join refunds r on r.payment_id = p.id
            where p.id in (select payment_id from refunds where created_at >= :since and created_at < :until)
            group by p.id, p.refunded_paise
            """;

    static final String PAYOUTS = """
            select o.id, o.status, o.amount_paise, j.journal_id, j.gross,
                   s.journal_id as settlement_id, s.gross as settlement_gross
            from payouts o
            %s
            %s
            where o.created_at >= :since and o.created_at < :until
            """.formatted(JOURNAL_FOR.formatted("payout", "o", "j"),
            JOURNAL_FOR.formatted("payout-settlement", "o", "s"));

    private static final String RECORD_EXISTS = """
            case when split_part(je.reference, ':', 2) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                then case split_part(je.reference, ':', 1)
                    when 'payment' then exists (select 1 from payments p
                        where p.id = split_part(je.reference, ':', 2)::uuid)
                    when 'refund' then exists (select 1 from refunds r
                        where r.id = split_part(je.reference, ':', 2)::uuid)
                    when 'payout' then exists (select 1 from payouts o
                        where o.id = split_part(je.reference, ':', 2)::uuid)
                    when 'payout-settlement' then exists (select 1 from payouts o
                        where o.id = split_part(je.reference, ':', 2)::uuid)
                    else true end
                else split_part(je.reference, ':', 1) not in ('payment', 'refund', 'payout', 'payout-settlement')
            end
            """;

    static final String JOURNALS = """
            select je.id, je.reference, coalesce(sum(po.amount_paise), 0) as net, count(po.id) as lines,
                   %s as has_record
            from journal_entries je
            left join postings po on po.journal_id = je.id
            where je.created_at >= :since and je.created_at < :until
            group by je.id, je.reference
            """.formatted(RECORD_EXISTS);

    private ReconciliationQueries() {
    }
}
