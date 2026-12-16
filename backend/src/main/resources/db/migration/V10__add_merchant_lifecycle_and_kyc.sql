alter table merchants
    add column status           varchar(20) not null default 'ACTIVE',
    add column status_reason    varchar(255),
    add column handle           varchar(40),
    add column kyc_submitted_at timestamptz,
    add column activated_at     timestamptz;

update merchants
set activated_at = created_at,
    handle       = 'merchant' || substr(replace(id::text, '-', ''), 1, 6);

alter table merchants
    alter column status set default 'PENDING_KYC',
    add constraint merchants_status_check
        check (status in ('PENDING_KYC', 'UNDER_REVIEW', 'ACTIVE', 'REJECTED', 'SUSPENDED')),
    add constraint merchants_live_has_handle
        check (status not in ('ACTIVE', 'SUSPENDED') or (handle is not null and activated_at is not null));

create unique index merchants_handle_key on merchants (handle);
create index merchants_status_idx on merchants (status, created_at);

create table merchant_kyc (
    merchant_id    uuid primary key references merchants (id),
    legal_name     varchar(120) not null,
    business_type  varchar(30)  not null,
    category       varchar(30)  not null,
    city           varchar(80)  not null,
    pan            varchar(10)  not null,
    gstin          varchar(15),
    account_holder varchar(120) not null,
    account_last4  varchar(4)   not null,
    ifsc           varchar(11)  not null,
    updated_at     timestamptz  not null default now()
);

create table merchant_events (
    id            uuid primary key,
    merchant_id   uuid        not null references merchants (id),
    type          varchar(30) not null,
    actor_user_id uuid references users (id),
    note          varchar(255),
    created_at    timestamptz not null default now()
);

create index merchant_events_merchant_idx on merchant_events (merchant_id, created_at);
