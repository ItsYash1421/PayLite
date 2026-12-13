create table users (
    id            uuid primary key,
    email         varchar(254) not null,
    password_hash varchar(100) not null,
    full_name     varchar(120) not null,
    role          varchar(30)  not null,
    merchant_id   uuid references merchants (id),
    created_at    timestamptz  not null default now(),
    constraint users_role_check check (role in ('CUSTOMER', 'MERCHANT_ADMIN', 'MERCHANT_VIEWER')),
    constraint users_merchant_shape_check check ((role = 'CUSTOMER') = (merchant_id is null))
);

create unique index users_email_key on users (lower(email));

alter table accounts
    add constraint accounts_owner_user_fk foreign key (owner_user_id) references users (id);
