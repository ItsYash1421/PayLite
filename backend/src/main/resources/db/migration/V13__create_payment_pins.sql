create table payment_pins (
    user_id         uuid primary key references users (id),
    pin_hash        varchar(100) not null,
    failed_attempts integer      not null default 0,
    locked_until    timestamptz,
    updated_at      timestamptz  not null default now(),
    constraint payment_pins_attempts_non_negative check (failed_attempts >= 0)
);
