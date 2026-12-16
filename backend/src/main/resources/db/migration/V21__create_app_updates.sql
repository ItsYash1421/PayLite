create table app_update_blobs (
    sha256     varchar(64) primary key,
    size_bytes integer     not null,
    bytes      bytea       not null,
    created_at timestamptz not null default now(),
    constraint app_update_blobs_size_check check (size_bytes > 0 and size_bytes <= 16777216)
);

create table app_releases (
    id                 uuid primary key,
    platform           varchar(10)  not null,
    runtime_version    varchar(20)  not null,
    label              integer,
    status             varchar(12)  not null,
    message            varchar(200) not null,
    mandatory          boolean      not null default false,
    entry_path         varchar(300) not null,
    total_bytes        bigint       not null,
    created_at         timestamptz  not null default now(),
    created_by_user_id uuid references users (id),
    published_at       timestamptz,
    rolled_back_at     timestamptz,
    constraint app_releases_platform_check check (platform in ('IOS', 'ANDROID')),
    constraint app_releases_status_check check (status in ('DRAFT', 'ACTIVE', 'ROLLED_BACK')),
    constraint app_releases_label_when_published check ((status = 'DRAFT') = (label is null)),
    constraint app_releases_label_unique unique (platform, runtime_version, label)
);

create index app_releases_latest_idx on app_releases (platform, runtime_version, status, label desc);

create table app_release_files (
    release_id uuid         not null references app_releases (id) on delete cascade,
    path       varchar(300) not null,
    sha256     varchar(64)  not null,
    size_bytes integer      not null,
    primary key (release_id, path),
    constraint app_release_files_size_check check (size_bytes > 0 and size_bytes <= 16777216)
);
