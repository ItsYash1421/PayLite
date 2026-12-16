create table reconciliation_runs (
    id               uuid primary key,
    day              date         not null,
    status           varchar(20)  not null,
    trigger_source   varchar(20)  not null,
    started_by       uuid references users (id),
    started_at       timestamptz  not null,
    finished_at      timestamptz,
    payments_checked int          not null default 0,
    refunds_checked  int          not null default 0,
    payouts_checked  int          not null default 0,
    journals_checked int          not null default 0,
    gateway_checked  int          not null default 0,
    gateway_skipped  int          not null default 0,
    mismatch_count   int          not null default 0,
    error            varchar(500),
    constraint reconciliation_runs_status check (status in ('RUNNING', 'COMPLETED', 'FAILED')),
    constraint reconciliation_runs_trigger check (trigger_source in ('SCHEDULED', 'MANUAL'))
);

create unique index reconciliation_runs_one_running_per_day on reconciliation_runs (day) where status = 'RUNNING';
create index reconciliation_runs_started on reconciliation_runs (started_at desc);

create table reconciliation_mismatches (
    id              uuid primary key,
    run_id          uuid         not null references reconciliation_runs (id),
    kind            varchar(40)  not null,
    reference_type  varchar(20)  not null,
    reference_id    uuid,
    reference       varchar(100) not null,
    expected_paise  bigint,
    actual_paise    bigint,
    detail          varchar(300) not null,
    created_at      timestamptz  not null,
    resolved_at     timestamptz,
    resolved_by     uuid references users (id),
    resolution_note varchar(300)
);

create index reconciliation_mismatches_run on reconciliation_mismatches (run_id);
create index reconciliation_mismatches_open on reconciliation_mismatches (created_at desc) where resolved_at is null;
