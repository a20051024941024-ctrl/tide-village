-- 303 漫畫排版（雲端版）：每一話的設定、每格的圖
-- 可以重複貼上執行，不會刪資料。不會動到其他遊戲的資料表，也不會改登入設定。
-- 安全：資料表不開放直接讀寫，只能透過下面的函式，而且要帶「漫畫密碼」。
--       資料庫裡只存密碼的雜湊，密碼本身不在這個檔案、也不在 github。

create table if not exists public.comic_auth (
  id int primary key default 1 check (id = 1),
  code_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.comic_eps (
  id text primary key check (char_length(id) between 1 and 40),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.comic_imgs (
  id text primary key check (char_length(id) between 1 and 40),
  mime text not null default 'image/jpeg',
  b64 text not null check (char_length(b64) <= 3000000),   -- 一張圖最多約 2MB
  created_at timestamptz not null default now()
);
alter table public.comic_auth enable row level security;
alter table public.comic_eps enable row level security;
alter table public.comic_imgs enable row level security;
-- 不建任何 policy：一般連線讀不到、寫不到，只能走下面的函式。

-- 密碼對不對
create or replace function public.comic_ok(p_code text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.comic_auth where code_hash = encode(sha256(convert_to(coalesce(p_code, ''), 'UTF8')), 'hex'));
$$;

-- 第一次設定密碼（只有還沒設定過的時候才有用）
create or replace function public.comic_claim(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_code, '')) < 16 then raise exception 'code too short'; end if;
  if exists (select 1 from public.comic_auth) then return public.comic_ok(p_code); end if;
  insert into public.comic_auth (id, code_hash) values (1, encode(sha256(convert_to(p_code, 'UTF8')), 'hex'));
  return true;
end $$;

-- 讀全部的話
create or replace function public.comic_get(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.comic_ok(p_code) then raise exception 'bad code'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'data', data, 'at', updated_at) order by id) from public.comic_eps), '[]'::jsonb);
end $$;

-- 存一話
create or replace function public.comic_save_ep(p_code text, p_id text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.comic_ok(p_code) then raise exception 'bad code'; end if;
  if octet_length(p_data::text) > 300000 then raise exception 'too big'; end if;
  insert into public.comic_eps (id, data, updated_at) values (p_id, p_data, now())
  on conflict (id) do update set data = excluded.data, updated_at = now();
end $$;

-- 刪一話
create or replace function public.comic_del_ep(p_code text, p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.comic_ok(p_code) then raise exception 'bad code'; end if;
  delete from public.comic_eps where id = p_id;
end $$;

-- 放一張圖
create or replace function public.comic_img_put(p_code text, p_id text, p_mime text, p_b64 text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.comic_ok(p_code) then raise exception 'bad code'; end if;
  if (select count(*) from public.comic_imgs) > 2000 then raise exception 'too many images'; end if;
  insert into public.comic_imgs (id, mime, b64) values (p_id, coalesce(p_mime, 'image/jpeg'), p_b64)
  on conflict (id) do nothing;
end $$;

-- 拿圖（一次最多 6 張）
create or replace function public.comic_img_get(p_code text, p_ids text[]) returns table (id text, mime text, b64 text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.comic_ok(p_code) then raise exception 'bad code'; end if;
  return query select i.id, i.mime, i.b64 from public.comic_imgs i where i.id = any (p_ids[1:6]);
end $$;

-- 刪不用的圖
create or replace function public.comic_img_del(p_code text, p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.comic_ok(p_code) then raise exception 'bad code'; end if;
  delete from public.comic_imgs where id = p_id;
end $$;

revoke all on function public.comic_ok(text) from public;
grant execute on function public.comic_claim(text), public.comic_get(text), public.comic_save_ep(text, text, jsonb), public.comic_del_ep(text, text),
  public.comic_img_put(text, text, text, text), public.comic_img_get(text, text[]), public.comic_img_del(text, text) to anon, authenticated;
