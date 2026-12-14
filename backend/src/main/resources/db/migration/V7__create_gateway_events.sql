create table gateway_events (
    id          varchar(100) primary key,
    provider    varchar(20)  not null,
    type        varchar(60)  not null,
    payload     text         not null,
    outcome     varchar(30),
    received_at timestamptz  not null default now()
);

create index gateway_events_received_at_idx on gateway_events (received_at);
