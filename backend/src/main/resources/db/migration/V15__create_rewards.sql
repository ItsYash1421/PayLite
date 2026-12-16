alter table accounts drop constraint accounts_type_check;
alter table accounts drop constraint accounts_owner_shape_check;

alter table accounts
    add constraint accounts_type_check check (type in
        ('CUSTOMER_WALLET', 'MERCHANT_SETTLEMENT', 'GATEWAY_CLEARING', 'FEES', 'PAYOUT_CLEARING', 'REWARDS')),
    add constraint accounts_owner_shape_check check (
        (type = 'CUSTOMER_WALLET' and owner_user_id is not null and merchant_id is null and code is null)
        or (type = 'MERCHANT_SETTLEMENT' and merchant_id is not null and owner_user_id is null and code is null)
        or (type in ('GATEWAY_CLEARING', 'FEES', 'PAYOUT_CLEARING', 'REWARDS')
            and code is not null and owner_user_id is null and merchant_id is null)
    );

insert into accounts (id, type, code)
values (gen_random_uuid(), 'REWARDS', 'REWARDS');

create table reward_cards (
    id          uuid primary key,
    user_id     uuid        not null references users (id),
    payment_id  uuid        not null references payments (id),
    coins       integer     not null,
    status      varchar(20) not null,
    created_at  timestamptz not null default now(),
    revealed_at timestamptz,
    voided_at   timestamptz,
    version     bigint      not null default 0,
    constraint reward_cards_payment_key unique (payment_id),
    constraint reward_cards_coins_positive check (coins > 0),
    constraint reward_cards_status_check check (status in ('LOCKED', 'REVEALED', 'VOID')),
    constraint reward_cards_status_shape check (
        (status = 'LOCKED' and revealed_at is null and voided_at is null)
        or (status = 'REVEALED' and revealed_at is not null and voided_at is null)
        or (status = 'VOID' and revealed_at is null and voided_at is not null)
    )
);

create index reward_cards_user_created_idx on reward_cards (user_id, created_at desc);

create table coin_redemptions (
    id           uuid primary key,
    user_id      uuid        not null references users (id),
    coins        integer     not null,
    amount_paise bigint      not null,
    created_at   timestamptz not null default now(),
    constraint coin_redemptions_coins_positive check (coins > 0),
    constraint coin_redemptions_amount_positive check (amount_paise > 0)
);

create index coin_redemptions_user_idx on coin_redemptions (user_id, created_at desc);
