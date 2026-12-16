create table feature_flags (
    key                varchar(40)  primary key,
    enabled            boolean      not null,
    description        varchar(200) not null,
    updated_at         timestamptz  not null default now(),
    updated_by_user_id uuid references users (id)
);

insert into feature_flags (key, enabled, description)
values ('SCAN_PAY', true, 'Scan a QR or enter a handle to pay a shop'),
       ('ADD_MONEY', true, 'Add money to the wallet through the gateway'),
       ('PAY_AGAIN', true, 'Shops paid before, shown on Home'),
       ('REWARDS', true, 'Coins on payments, reward cards and redeeming to the wallet'),
       ('SPENDS', true, 'Spends tab with charts by period'),
       ('HOME_BANNERS', true, 'Banners on Home served by the backend');

create table banners (
    id                 uuid primary key,
    title              varchar(60)  not null,
    body               varchar(120) not null,
    art                varchar(20)  not null,
    tone               varchar(20)  not null,
    cta_label          varchar(30),
    cta_target         varchar(20),
    image_url          varchar(500),
    audience           varchar(20)  not null,
    priority           integer      not null default 0,
    active             boolean      not null default true,
    starts_at          timestamptz,
    ends_at            timestamptz,
    created_at         timestamptz  not null default now(),
    updated_at         timestamptz  not null default now(),
    updated_by_user_id uuid references users (id),
    constraint banners_art_check check (art in ('COINS', 'SCAN', 'WALLET', 'SHIELD', 'GIFT', 'CHART', 'RECEIPT')),
    constraint banners_tone_check check (tone in ('NAVY', 'CYAN', 'GREEN', 'AMBER')),
    constraint banners_audience_check
        check (audience in ('EVERYONE', 'NO_PAYMENTS', 'HAS_PAYMENTS', 'HAS_COINS')),
    constraint banners_cta_target_check
        check (cta_target in ('ADD_MONEY', 'SCAN', 'REWARDS', 'SPENDS', 'HISTORY', 'WALLET_PIN')),
    constraint banners_cta_shape check ((cta_label is null) = (cta_target is null)),
    constraint banners_window_check check (starts_at is null or ends_at is null or ends_at > starts_at),
    constraint banners_image_https check (image_url is null or image_url like 'https://%')
);

create index banners_active_priority_idx on banners (active, priority desc);

insert into banners (id, title, body, art, tone, cta_label, cta_target, audience, priority)
values (gen_random_uuid(), 'Make your first payment', 'Scan any GenzPay QR and earn coins on it', 'SCAN', 'NAVY',
        'Scan a QR', 'SCAN', 'NO_PAYMENTS', 100),
       (gen_random_uuid(), 'Coins on every payment', 'Reveal a reward card after each payment', 'COINS', 'AMBER',
        'See rewards', 'REWARDS', 'EVERYONE', 80),
       (gen_random_uuid(), 'Add money in seconds', 'Netbanking, UPI or card through Razorpay', 'WALLET', 'CYAN',
        'Add money', 'ADD_MONEY', 'EVERYONE', 60),
       (gen_random_uuid(), 'Know where it goes', 'Your spends by week, month and year', 'CHART', 'GREEN',
        'Open spends', 'SPENDS', 'HAS_PAYMENTS', 40),
       (gen_random_uuid(), 'Your PIN stays yours', 'GenzPay never asks for your PIN on a call', 'SHIELD', 'NAVY',
        null, null, 'EVERYONE', 20);
