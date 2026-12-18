create table public.kenrori_discord (
 owner uuid primary key references auth.users(id) on delete cascade,
 hook text not null check (length(hook) between 32 and 512),
 enabled boolean not null default true,
 mention boolean not null default false,
 revision uuid not null default gen_random_uuid()
);
alter table public.kenrori_discord enable row level security;
revoke all on public.kenrori_discord from public, anon, authenticated;
grant select,insert,update,delete on public.kenrori_discord to service_role;
