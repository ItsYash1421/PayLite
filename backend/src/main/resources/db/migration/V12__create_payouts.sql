alter table accounts drop constraint accounts_type_check;
alter table accounts drop constraint accounts_owner_shape_check;

alter table accounts
    add constraint accounts_type_check check (type in
        ('CUSTOMER_WALLET', 'MERCHANT_SETTLEMENT', 'GATEWAY_CLEARING', 'FEES', 'PAYOUT_CLEARING')),
    add constraint accounts_owner_shape_check check (
        (type = 'CUSTOMER_WALLET' and owner_user_id is not null and merchant_id is null and code is null)
        or (type = 'MERCHANT_SETTLEMENT' and merchant_id is not null and owner_user_id is null and code is null)
        or (type in ('GATEWAY_CLEARING', 'FEES', 'PAYOUT_CLEARING')
            and code is not null and owner_user_id is null and merchant_id is null)
    );

insert into accounts (id, type, code)
values (gen_random_uuid(), 'PAYOUT_CLEARING', 'PAYOUT_CLEARING');

create table payouts (
    id            uuid primary key,
    merchant_id   uuid        not null references merchants (id),
    amount_paise  bigint      not null,
    status        varchar(20) not null,
    account_last4 varchar(4)  not null,
    ifsc          varchar(11) not null,
    utr           varchar(30),
    requested_by  uuid        not null references users (id),
    created_at    timestamptz not null default now(),
    paid_at       timestamptz,
    constraint payouts_amount_positive check (amount_paise > 0),
    constraint payouts_status_check check (status in ('PROCESSING', 'PAID')),
    constraint payouts_paid_shape check ((status = 'PAID') = (utr is not null and paid_at is not null)),
    constraint payouts_utr_key unique (utr)
);

create index payouts_merchant_idx on payouts (merchant_id, created_at);
create index payouts_status_idx on payouts (status, created_at);
