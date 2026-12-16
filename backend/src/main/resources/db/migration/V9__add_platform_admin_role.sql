alter table users drop constraint users_role_check;
alter table users drop constraint users_merchant_shape_check;

alter table users
    add constraint users_role_check
        check (role in ('CUSTOMER', 'MERCHANT_ADMIN', 'MERCHANT_VIEWER', 'PLATFORM_ADMIN')),
    add constraint users_merchant_shape_check
        check ((role in ('CUSTOMER', 'PLATFORM_ADMIN')) = (merchant_id is null));
