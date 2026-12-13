create table journal_entries (
    id          uuid primary key,
    type        varchar(40)  not null,
    reference   varchar(100) not null,
    description varchar(255),
    created_at  timestamptz  not null default now(),
    constraint journal_entries_reference_key unique (reference)
);

create table postings (
    id           uuid primary key,
    journal_id   uuid        not null references journal_entries (id),
    account_id   uuid        not null references accounts (id),
    amount_paise bigint      not null,
    created_at   timestamptz not null default now(),
    constraint postings_amount_non_zero check (amount_paise <> 0),
    constraint postings_one_line_per_account unique (journal_id, account_id)
);

create index postings_account_id_idx on postings (account_id);

create function assert_journal_balanced() returns trigger
    language plpgsql as
$$
begin
    if (select coalesce(sum(amount_paise), 0) from postings where journal_id = new.journal_id) <> 0 then
        raise exception 'journal % is unbalanced', new.journal_id using errcode = '23514';
    end if;
    if (select count(*) from postings where journal_id = new.journal_id) < 2 then
        raise exception 'journal % needs at least two postings', new.journal_id using errcode = '23514';
    end if;
    return null;
end;
$$;

create constraint trigger postings_journal_balanced
    after insert on postings
    deferrable initially deferred
    for each row
execute function assert_journal_balanced();

create function reject_ledger_mutation() returns trigger
    language plpgsql as
$$
begin
    raise exception 'ledger rows are append-only' using errcode = '55000';
end;
$$;

create trigger journal_entries_append_only
    before update or delete on journal_entries
    for each row
execute function reject_ledger_mutation();

create trigger postings_append_only
    before update or delete on postings
    for each row
execute function reject_ledger_mutation();
