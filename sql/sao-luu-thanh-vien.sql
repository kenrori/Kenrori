-- Sao lưu dữ liệu thành viên cho trang quản trị (Tổng quan, mục Bảo trì).
-- Chỉ đọc, không sửa hay xóa gì. Chạy lại nhiều lần không sao.
-- Cần đủ hai điều kiện: đúng mật khẩu kiểm duyệt của chủ web VÀ đang đăng nhập tài khoản quản trị.
--   member_backup(p)               danh sách bảng kèm số dòng, tài khoản (id, email, ngày tạo), danh sách ảnh
--   member_backup(p, t, off, lim)  các dòng của bảng t từ vị trí off, mỗi lượt tối đa khoảng 1,5 MB
create or replace function public.member_backup(p text, t text default null, off integer default 0, lim integer default 1000)
returns jsonb
language plpgsql
stable security definer
set search_path to 'public'
as $$
declare
  -- Không bao giờ đưa ra: mã băm mật khẩu, webhook Discord, dấu vết IP và lượt đọc, bộ đếm giọng đọc
  skip constant text[] := array['comment_secret', 'comment_bans', 'chapter_read_seen', 'kenrori_discord', 'tts_files', 'tts_use'];
  hide text[]; keys text; r record; n bigint; l jsonb := '[]'; rows jsonb; got integer;
begin
  if not public.owner_ok(p) then perform pg_sleep(1); raise exception 'Mật khẩu kiểm duyệt không đúng'; end if;
  if not public.is_admin() then raise exception 'Hãy đăng nhập web bằng tài khoản quản trị rồi thử lại'; end if;

  if t is null then
    for r in select c.relname::text as name from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname <> all (skip) order by 1 loop
      execute format('select count(*) from public.%I', r.name) into n;
      l := l || jsonb_build_object('t', r.name, 'n', n);
    end loop;
    return jsonb_build_object('v', 1, 'at', now(), 'tables', l, 'skip', to_jsonb(skip),
      'users', (select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email, 'created_at', u.created_at) order by u.created_at), '[]') from auth.users u),
      'files', (select coalesce(jsonb_agg(jsonb_build_object('b', o.bucket_id, 'n', o.name, 's', (o.metadata ->> 'size')::bigint) order by o.bucket_id, o.name), '[]')
                from storage.objects o join storage.buckets b on b.id = o.bucket_id where b.public and o.bucket_id <> 'tts'));
  end if;

  if t = any (skip) or not exists (select 1 from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname = t) then
    raise exception 'Bảng này không nằm trong bản sao lưu';
  end if;
  -- Bỏ cột tự tính và dấu vết của người bình luận ẩn danh; xếp theo khóa chính để các lượt nối tiếp nhau
  select coalesce(array_agg(a.attname::text), '{}') into hide from pg_attribute a
    where a.attrelid = format('public.%I', t)::regclass and a.attnum > 0 and not a.attisdropped
      and (a.attgenerated <> '' or (t = 'comments' and a.attname in ('ip_hash', 'token_hash')));
  select string_agg(format('x.%I', a.attname), ', ' order by k.i) into keys
    from pg_index i cross join lateral unnest(i.indkey) with ordinality as k(num, i)
    join pg_attribute a on a.attrelid = i.indrelid and a.attnum = k.num
    where i.indrelid = format('public.%I', t)::regclass and i.indisprimary;
  if keys is null then raise exception 'Bảng % chưa có khóa chính', t; end if;
  execute format($q$
    with a as (select row_number() over (order by %2$s) as i, to_jsonb(x) - $3 as j from public.%1$I x order by %2$s offset $1 limit $2),
         b as (select i, j, sum(octet_length(j::text)) over (order by i) as s from a)
    select coalesce(jsonb_agg(j order by i), '[]'), count(*) from b where s <= 1500000 or i = $1 + 1 $q$, t, keys)
    into rows, got using greatest(off, 0), least(greatest(lim, 1), 5000), hide;
  return jsonb_build_object('t', t, 'rows', rows, 'next', case when got = 0 then null else greatest(off, 0) + got end);
end $$;

revoke all on function public.member_backup(text, text, integer, integer) from public, anon;
grant execute on function public.member_backup(text, text, integer, integer) to authenticated;
