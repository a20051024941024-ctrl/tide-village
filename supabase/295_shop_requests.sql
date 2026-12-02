-- 295 伺服器市集：委託板（玩家發委託「幫我蓋刷鐵機」，附教學連結或圖片，別人出價來接）
-- 可以重複貼上執行，不會刪資料。

create table if not exists public.shop_requests (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid(),
  owner_name text not null default '' check (char_length(owner_name) <= 30),
  contact text not null default '' check (char_length(contact) <= 40),
  title text not null check (char_length(title) between 1 and 60),
  descr text not null default '' check (char_length(descr) <= 1000),
  cat text not null default 'build' check (char_length(cat) <= 20),
  budget int not null default 0 check (budget between 0 and 10000000),
  cur text not null default 'diamond' check (char_length(cur) between 1 and 20),
  link text not null default '' check (char_length(link) <= 400 and (link = '' or link ~* '^https?://')),
  photos jsonb not null default '[]',
  address text not null default '' check (char_length(address) <= 120),
  mats text not null default '' check (char_length(mats) <= 10),
  deadline text not null default '' check (char_length(deadline) <= 40),
  status text not null default 'open' check (status in ('open', 'taken', 'delivered', 'done', 'cancelled')),
  taker uuid,
  taker_name text not null default '',
  taker_contact text not null default '',
  price int,
  price_cur text not null default '',
  log jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shop_requests_status on public.shop_requests (status, created_at desc);

create table if not exists public.shop_offers (
  id uuid primary key default gen_random_uuid(),
  req_id uuid not null references public.shop_requests (id) on delete cascade,
  user_id uuid not null default auth.uid(),
  name text not null default '' check (char_length(name) <= 30),
  contact text not null default '' check (char_length(contact) <= 40),
  price int not null default 0 check (price between 0 and 10000000),
  cur text not null default 'diamond' check (char_length(cur) between 1 and 20),
  msg text not null default '' check (char_length(msg) <= 300),
  created_at timestamptz not null default now(),
  unique (req_id, user_id)
);

alter table public.shop_requests enable row level security;
alter table public.shop_offers enable row level security;

-- 委託大家都看得到；自己發、自己改文字（狀態只能用下面的函式改）
drop policy if exists shop_req_sel on public.shop_requests;
create policy shop_req_sel on public.shop_requests for select using (true);
drop policy if exists shop_req_ins on public.shop_requests;
create policy shop_req_ins on public.shop_requests for insert with check (owner = auth.uid() and status = 'open' and taker is null);
drop policy if exists shop_req_upd on public.shop_requests;
create policy shop_req_upd on public.shop_requests for update using (owner = auth.uid()) with check (owner = auth.uid());

create or replace function public.shop_req_guard() returns trigger language plpgsql as $$
begin
  if current_setting('shop.req_op', true) = '1' then return new; end if;
  new.status := old.status; new.owner := old.owner; new.taker := old.taker; new.taker_name := old.taker_name; new.taker_contact := old.taker_contact;
  new.price := old.price; new.price_cur := old.price_cur; new.log := old.log; new.created_at := old.created_at; new.updated_at := now();
  return new;
end $$;
drop trigger if exists shop_req_guard on public.shop_requests;
create trigger shop_req_guard before update on public.shop_requests for each row execute function public.shop_req_guard();

-- 出價：大家看得到（只有幾個人在用，透明比較好）；自己出、自己改、自己收回；不能接自己的委託
drop policy if exists shop_off_sel on public.shop_offers;
create policy shop_off_sel on public.shop_offers for select using (true);
drop policy if exists shop_off_ins on public.shop_offers;
create policy shop_off_ins on public.shop_offers for insert with check (user_id = auth.uid()
  and exists (select 1 from public.shop_requests r where r.id = req_id and r.status = 'open' and r.owner <> auth.uid()));
drop policy if exists shop_off_upd on public.shop_offers;
create policy shop_off_upd on public.shop_offers for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists shop_off_del on public.shop_offers;
create policy shop_off_del on public.shop_offers for delete using (user_id = auth.uid());

grant select on public.shop_requests, public.shop_offers to anon, authenticated;
grant insert, update on public.shop_requests to authenticated;
grant insert, update, delete on public.shop_offers to authenticated;

-- 發委託的人選一個出價 → 這個人接下委託
create or replace function public.shop_req_accept(p_req uuid, p_offer uuid) returns public.shop_requests
language plpgsql security definer set search_path = public as $$
declare r public.shop_requests; o public.shop_offers;
begin
  select * into r from public.shop_requests where id = p_req for update;
  if r.id is null then raise exception '找不到這個委託'; end if;
  if r.owner <> auth.uid() then raise exception '只有發委託的人可以選'; end if;
  if r.status <> 'open' then raise exception '這個委託已經有人接了'; end if;
  select * into o from public.shop_offers where id = p_offer and req_id = p_req;
  if o.id is null then raise exception '找不到這個出價'; end if;
  perform set_config('shop.req_op', '1', true);
  update public.shop_requests set status = 'taken', taker = o.user_id, taker_name = o.name, taker_contact = o.contact, price = o.price, price_cur = o.cur, updated_at = now(),
    log = log || jsonb_build_array(jsonb_build_object('s', 'taken', 't', now(), 'who', o.name)) where id = p_req returning * into r;
  perform set_config('shop.req_op', '0', true);
  return r;
end $$;

-- 進度：接的人按「完工」；發委託的人按「驗收完成」或「取消」；接的人也可以放棄（回到徵求中）
create or replace function public.shop_req_status(p_req uuid, p_status text) returns public.shop_requests
language plpgsql security definer set search_path = public as $$
declare r public.shop_requests; ok boolean := false; own boolean; tk boolean;
begin
  select * into r from public.shop_requests where id = p_req for update;
  if r.id is null then raise exception '找不到這個委託'; end if;
  own := r.owner = auth.uid(); tk := r.taker = auth.uid();
  ok := (own and p_status = 'cancelled' and r.status in ('open', 'taken'))
     or (own and p_status = 'done' and r.status in ('taken', 'delivered'))
     or (tk and p_status = 'delivered' and r.status = 'taken')
     or (tk and p_status = 'open' and r.status = 'taken');
  if not ok then raise exception '這個委託現在不能改成這個狀態'; end if;
  perform set_config('shop.req_op', '1', true);
  if p_status = 'open' then
    delete from public.shop_offers where req_id = p_req and user_id = r.taker;
    update public.shop_requests set status = 'open', taker = null, taker_name = '', taker_contact = '', price = null, price_cur = '', updated_at = now(),
      log = log || jsonb_build_array(jsonb_build_object('s', 'giveup', 't', now())) where id = p_req returning * into r;
  else
    update public.shop_requests set status = p_status, updated_at = now(),
      log = log || jsonb_build_array(jsonb_build_object('s', p_status, 't', now())) where id = p_req returning * into r;
  end if;
  perform set_config('shop.req_op', '0', true);
  return r;
end $$;

revoke all on function public.shop_req_accept(uuid, uuid) from public, anon;
revoke all on function public.shop_req_status(uuid, text) from public, anon;
grant execute on function public.shop_req_accept(uuid, uuid) to authenticated;
grant execute on function public.shop_req_status(uuid, text) to authenticated;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shop_requests') then
    alter publication supabase_realtime add table public.shop_requests;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shop_offers') then
    alter publication supabase_realtime add table public.shop_offers;
  end if;
exception when undefined_object then null; end $$;
