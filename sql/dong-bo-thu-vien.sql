-- Đồng bộ Thư viện theo tài khoản: bộ đang theo dõi, chỗ đọc dở, chương đã đọc, dấu trang.
-- Thêm một bảng và một hàm mới, không đụng bảng nào đang có. Chạy lại nhiều lần không sao.
-- Trình duyệt chỉ gọi được hàm library_sync; bảng không mở trực tiếp cho ai. Cách ghép dữ liệu nằm ở js/thu-vien.js.
create table if not exists public.library_items (
  user_id uuid not null references public.profiles(id) on delete cascade,
  k text not null check (k ~ '^((novel|manga):[a-z0-9-]{1,200}|st:[0-9a-f-]{36})$'),
  v jsonb not null check (jsonb_typeof(v) = 'object' and octet_length(v::text) <= 60000),
  rev bigint not null,
  at timestamptz not null default now(),
  primary key (user_id, k)
);
create index if not exists library_items_rev on public.library_items (user_id, rev);
alter table public.library_items enable row level security;
revoke all on public.library_items from public, anon, authenticated;

-- since: số bản đã nhận lần trước. items: [{k, v, b}], b là số bản của dòng đó mà máy này đang dựa vào (0 nếu chưa có).
-- Dòng nào máy khác đã sửa sau bản b thì không ghi đè mà trả về để máy này ghép lại rồi gửi lần nữa.
create or replace function public.library_sync(since bigint default 0, items jsonb default '[]')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  me uuid := auth.uid(); top bigint; n integer; it jsonb; cur bigint; bad text[] := '{}'; done boolean := false;
begin
  if me is null or not exists (select 1 from public.profiles p where p.id = me) then raise exception 'Hãy đăng nhập để đồng bộ Thư viện'; end if;
  if jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items) > 200 then raise exception 'Mỗi lượt gửi tối đa 200 bộ'; end if;
  -- Mỗi người một hàng đợi: hai máy gửi cùng lúc thì lần lượt từng máy, số bản không bao giờ nhảy cóc
  perform pg_advisory_xact_lock(hashtextextended('library:' || me::text, 0));
  select coalesce(max(l.rev), 0), count(*) into top, n from public.library_items l where l.user_id = me;
  for it in select * from jsonb_array_elements(items) loop
    select l.rev into cur from public.library_items l where l.user_id = me and l.k = it ->> 'k';
    if coalesce(cur, 0) <> coalesce((it ->> 'b')::bigint, 0) then bad := bad || (it ->> 'k'); continue; end if;
    if cur is null then n := n + 1; if n > 3000 then raise exception 'Thư viện đồng bộ tối đa 3000 bộ'; end if; end if;
    insert into public.library_items as l (user_id, k, v, rev, at) values (me, it ->> 'k', it -> 'v', top + 1, now())
      on conflict (user_id, k) do update set v = excluded.v, rev = excluded.rev, at = excluded.at;
    done := true;
  end loop;
  return jsonb_build_object('rev', case when done then top + 1 else top end, 'bad', to_jsonb(bad),
    'rows', (select coalesce(jsonb_agg(jsonb_build_object('k', l.k, 'v', l.v, 'rev', l.rev) order by l.k), '[]')
             from public.library_items l where l.user_id = me and l.rev <= top and (l.rev > since or l.k = any (bad))));
end $$;

revoke all on function public.library_sync(bigint, jsonb) from public, anon;
grant execute on function public.library_sync(bigint, jsonb) to authenticated;
