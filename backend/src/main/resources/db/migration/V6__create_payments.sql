create table payments (
    id                 uuid primary key,
    kind               varchar(30)  not null,
    status             varchar(30)  not null,
    amount_paise       bigint       not null,
    fee_paise          bigint       not null default 0,
    refunded_paise     bigint       not null default 0,
    currency           varchar(3)   not null default 'INR',
    customer_user_id   uuid         not null references users (id),
    merchant_id        uuid references merchants (id),
    gateway            varchar(20),
    gateway_order_id   varchar(64),
    gateway_payment_id varchar(64),
    description        varchar(255),
    failure_code       varchar(60),
    failure_message    varchar(255),
    created_at         timestamptz  not null default now(),
    updated_at         timestamptz  not null default now(),
    version            bigint       not null default 0,
    constraint payments_gateway_order_key unique (gateway_order_id),
    constraint payments_kind_check check (kind in ('WALLET_TOP_UP', 'MERCHANT_PAYMENT')),
    constraint payments_status_check
        check (status in ('CREATED', 'PENDING', 'SUCCEEDED', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED')),
    constraint payments_amount_positive check (amount_paise > 0),
    constraint payments_fee_range check (fee_paise >= 0 and fee_paise <= amount_paise),
    constraint payments_refund_range check (refunded_paise >= 0 and refunded_paise <= amount_paise),
    constraint payments_kind_shape check (
        (kind = 'MERCHANT_PAYMENT' and merchant_id is not null and gateway is null)
        or (kind = 'WALLET_TOP_UP' and merchant_id is null and gateway is not null
            and fee_paise = 0 and refunded_paise = 0)
    )
);

create index payments_merchant_created_idx on payments (merchant_id, created_at desc);
create index payments_customer_created_idx on payments (customer_user_id, created_at desc);

create table payment_events (
    id           uuid primary key,
    payment_id   uuid        not null references payments (id),
    seq_no       integer     not null,
    type         varchar(30) not null,
    from_status  varchar(30),
    to_status    varchar(30),
    amount_paise bigint,
    detail       varchar(255),
    created_at   timestamptz not null default now(),
    constraint payment_events_order_key unique (payment_id, seq_no)
);

create table refunds (
    id                 uuid primary key,
    payment_id         uuid        not null references payments (id),
    amount_paise       bigint      not null,
    reason             varchar(255),
    created_by_user_id uuid        not null references users (id),
    created_at         timestamptz not null default now(),
    constraint refunds_amount_positive check (amount_paise > 0)
);

create index refunds_payment_id_idx on refunds (payment_id);
