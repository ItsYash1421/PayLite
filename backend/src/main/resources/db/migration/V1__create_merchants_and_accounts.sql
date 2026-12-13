create table merchants (
    id         uuid primary key,
    name       varchar(120) not null,
    created_at timestamptz  not null default now()
);

create table accounts (
    id            uuid primary key,
    type          varchar(30) not null,
    code          varchar(60) unique,
    owner_user_id uuid,
    merchant_id   uuid references merchants (id),
    currency      varchar(3)  not null default 'INR',
    created_at    timestamptz not null default now(),
    constraint accounts_type_check
        check (type in ('CUSTOMER_WALLET', 'MERCHANT_SETTLEMENT', 'GATEWAY_CLEARING', 'FEES')),
    constraint accounts_owner_shape_check check (
        (type = 'CUSTOMER_WALLET' and owner_user_id is not null and merchant_id is null and code is null)
        or (type = 'MERCHANT_SETTLEMENT' and merchant_id is not null and owner_user_id is null and code is null)
        or (type in ('GATEWAY_CLEARING', 'FEES') and code is not null and owner_user_id is null and merchant_id is null)
    )
);

create unique index accounts_one_wallet_per_user on accounts (owner_user_id) where type = 'CUSTOMER_WALLET';
create unique index accounts_one_settlement_per_merchant on accounts (merchant_id) where type = 'MERCHANT_SETTLEMENT';
