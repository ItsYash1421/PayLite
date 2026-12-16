create table team_invites (
    id          uuid primary key,
    merchant_id uuid         not null references merchants (id),
    email       varchar(254) not null,
    role        varchar(30)  not null,
    token_hash  varchar(64)  not null,
    invited_by  uuid         not null references users (id),
    created_at  timestamptz  not null default now(),
    expires_at  timestamptz  not null,
    accepted_at timestamptz,
    revoked_at  timestamptz,
    constraint team_invites_token_hash_key unique (token_hash),
    constraint team_invites_role_check check (role in ('MERCHANT_VIEWER')),
    constraint team_invites_closed_once check (accepted_at is null or revoked_at is null)
);

create index team_invites_merchant_idx on team_invites (merchant_id, created_at);
