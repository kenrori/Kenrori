create table public.translator_workspaces (
 owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
 slot text not null check(length(slot) between 1 and 180),
 revision bigint not null default 1 check(revision>0),
 payload text not null check(octet_length(payload)<=33554432),
 saved_at timestamptz not null default now(),
 primary key(owner,slot)
);
alter table public.translator_workspaces enable row level security;
revoke all on public.translator_workspaces from public,anon,authenticated;
grant select,insert,update,delete on public.translator_workspaces to authenticated;
create policy translator_own on public.translator_workspaces for all to authenticated
 using (owner=(select auth.uid())) with check (owner=(select auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit) values ('translator-originals','translator-originals',false,33554432);
create policy translator_files on storage.objects for all to authenticated
 using(bucket_id='translator-originals' and (storage.foldername(name))[1]=(select auth.uid())::text)
 with check(bucket_id='translator-originals' and (storage.foldername(name))[1]=(select auth.uid())::text and lower(storage.extension(name))='epub');
