create table banner_slots (
    placement            varchar(10) primary key,
    layout               varchar(10) not null,
    auto_advance_seconds integer     not null,
    max_banners          integer     not null,
    updated_at           timestamptz not null default now(),
    updated_by_user_id   uuid references users (id),
    constraint banner_slots_placement_check check (placement in ('HERO', 'STRIP')),
    constraint banner_slots_layout_check check (layout in ('CAROUSEL', 'SINGLE')),
    constraint banner_slots_auto_advance_check check (auto_advance_seconds between 0 and 30),
    constraint banner_slots_max_check check (max_banners between 1 and 10)
);

insert into banner_slots (placement, layout, auto_advance_seconds, max_banners)
values ('HERO', 'CAROUSEL', 6, 4),
       ('STRIP', 'CAROUSEL', 5, 6);

update banners
set active     = false,
    updated_at = now()
where placement = 'HERO'
  and title in ('Coins on every payment', 'Top up your wallet in seconds');
