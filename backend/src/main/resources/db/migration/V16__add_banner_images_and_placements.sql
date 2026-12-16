create table banner_images (
    id                 uuid primary key,
    name               varchar(80) not null unique,
    content_type       varchar(20) not null,
    width              integer     not null,
    height             integer     not null,
    size_bytes         integer     not null,
    sha256             varchar(64) not null unique,
    bytes              bytea       not null,
    created_at         timestamptz not null default now(),
    created_by_user_id uuid references users (id),
    constraint banner_images_type_check check (content_type in ('image/png', 'image/jpeg')),
    constraint banner_images_size_check check (size_bytes > 0 and size_bytes <= 1048576),
    constraint banner_images_dimensions_check check (width between 1 and 4096 and height between 1 and 4096)
);

alter table banners
    add column placement varchar(10) not null default 'STRIP',
    add column image_id  uuid references banner_images (id),
    add constraint banners_placement_check check (placement in ('HERO', 'STRIP')),
    add constraint banners_hero_needs_image check (placement <> 'HERO' or image_id is not null or image_url is not null);

create index banners_placement_idx on banners (placement, active, priority desc);

insert into feature_flags (key, enabled, description)
values ('HOME_HERO', true, 'Full-width cover banner at the top of Home');

update banners
set active     = false,
    updated_at = now()
where title in ('Make your first payment', 'Coins on every payment', 'Add money in seconds', 'Know where it goes',
                'Your PIN stays yours');
