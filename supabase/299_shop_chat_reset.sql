-- 299 伺服器市集：訂單裡買家和店家可以互傳訊息；管理員可以幫忘記密碼的人重設密碼
-- 可以重複貼上執行，不會刪資料。

create table if not exists public.shop_msgs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.shop_orders (id) on delete cascade,
  sender uuid not null default auth.uid(),
  who text not null default 'buyer' check (who in ('buyer', 'store')),
  name text not null default '' check (char_length(name) <= 30),
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists shop_msgs_order on public.shop_msgs (order_id, created_at);
alter table public.shop_msgs enable row level security;

-- 只有這張訂單的買家和店主看得到、傳得出去
create or replace function public.shop_in_order(p_order uuid) returns text language sql stable security definer set search_path = public as $$
  select case when o.buyer = auth.uid() then 'buyer' when exists (select 1 from public.shop_stores s where s.id = o.store_id and s.owner = auth.uid()) then 'store' end
  from public.shop_orders o where o.id = p_order;
$$;
drop policy if exists shop_msgs_sel on public.shop_msgs;
create policy shop_msgs_sel on public.shop_msgs for select using (public.shop_in_order(order_id) is not null);
drop policy if exists shop_msgs_ins on public.shop_msgs;
create policy shop_msgs_ins on public.shop_msgs for insert with check (sender = auth.uid() and who = public.shop_in_order(order_id));
grant select, insert on public.shop_msgs to authenticated;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shop_msgs') then
    alter publication supabase_realtime add table public.shop_msgs;
  end if;
exception when undefined_object then null; end $$;

-- 管理員重設密碼：輸入對方的登入名稱和新密碼（登入名稱換算方式跟 App 一樣）
create or replace function public.shop_admin_reset_pw(p_login text, p_pw text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare m text; n int;
begin
  if not public.shop_is_admin() then raise exception '只有管理員可以重設密碼'; end if;
  if char_length(coalesce(p_pw, '')) < 6 then raise exception '新密碼至少 6 個字'; end if;
  m := 'p' || left(encode(sha256(convert_to('mcshop:' || lower(btrim(p_login)), 'UTF8')), 'hex'), 40) || '@player.tide-village.app';
  update auth.users set encrypted_password = crypt(p_pw, gen_salt('bf')), updated_at = now() where email = m;
  get diagnostics n = row_count;
  if n = 0 then raise exception '找不到這個登入名稱（要先在「我」設定過登入名稱才行）'; end if;
  return 'ok';
end $$;
revoke all on function public.shop_admin_reset_pw(text, text) from public, anon;
grant execute on function public.shop_admin_reset_pw(text, text) to authenticated;
