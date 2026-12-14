alter table payments
    add column fee_refunded_paise bigint not null default 0,
    add constraint payments_fee_refund_range check (fee_refunded_paise >= 0 and fee_refunded_paise <= fee_paise);

alter table refunds
    add column fee_paise bigint not null default 0,
    add constraint refunds_fee_range check (fee_paise >= 0 and fee_paise <= amount_paise);
