create table webhook_endpoints (
    id          uuid primary key,
    merchant_id uuid         not null references merchants (id),
    url         varchar(500) not null,
    secret      varchar(80)  not null,
    event_types text[]       not null,
    enabled     boolean      not null default true,
    created_at  timestamptz  not null default now(),
    updated_at  timestamptz  not null default now(),
    constraint webhook_endpoints_has_events check (cardinality(event_types) > 0)
);

create index webhook_endpoints_merchant on webhook_endpoints (merchant_id);

create table webhook_events (
    id          uuid primary key,
    merchant_id uuid        not null references merchants (id),
    type        varchar(40) not null,
    payload     text        not null,
    created_at  timestamptz not null
);

create index webhook_events_merchant_created on webhook_events (merchant_id, created_at desc);

create table webhook_deliveries (
    id               uuid primary key,
    event_id         uuid         not null references webhook_events (id),
    endpoint_id      uuid         not null references webhook_endpoints (id),
    merchant_id      uuid         not null references merchants (id),
    event_type       varchar(40)  not null,
    status           varchar(20)  not null,
    attempts         int          not null default 0,
    next_attempt_at  timestamptz,
    last_attempt_at  timestamptz,
    last_status_code int,
    last_error       varchar(500),
    delivered_at     timestamptz,
    created_at       timestamptz  not null,
    version          bigint       not null default 0,
    constraint webhook_deliveries_once unique (event_id, endpoint_id),
    constraint webhook_deliveries_status check (status in ('PENDING', 'RETRYING', 'SUCCEEDED', 'DEAD'))
);

create index webhook_deliveries_due on webhook_deliveries (next_attempt_at)
    where status in ('PENDING', 'RETRYING');
create index webhook_deliveries_merchant_created on webhook_deliveries (merchant_id, created_at desc);

create table webhook_attempts (
    id            uuid primary key,
    delivery_id   uuid          not null references webhook_deliveries (id),
    attempt       int           not null,
    attempted_at  timestamptz   not null,
    status_code   int,
    error         varchar(500),
    duration_ms   int           not null,
    response_body varchar(1000),
    constraint webhook_attempts_once unique (delivery_id, attempt)
);
