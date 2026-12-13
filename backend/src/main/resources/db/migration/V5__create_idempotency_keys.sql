create table idempotency_keys (
    owner                 varchar(64)  not null,
    idempotency_key       varchar(255) not null,
    request_hash          varchar(64)  not null,
    status                varchar(20)  not null,
    response_status       integer,
    response_content_type varchar(100),
    response_body         bytea,
    created_at            timestamptz  not null,
    expires_at            timestamptz  not null,
    primary key (owner, idempotency_key),
    constraint idempotency_keys_status_check check (status in ('IN_PROGRESS', 'COMPLETED'))
);

create index idempotency_keys_expires_at_idx on idempotency_keys (expires_at);
