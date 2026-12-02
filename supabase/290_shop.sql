-- 290 伺服器市集（給麥塊原味生存伺服器的玩家交易 App）：店家、商品、訂單、照片
-- 遊戲裡沒有外掛，所以付錢、交貨都在遊戲裡做；這裡負責上架、下單、訂單進度。價格用遊戲裡的東西（鑽石、綠寶石…）。
-- 可以重複貼上執行（不會刪掉已經有的資料）。跟釣魚村的資料表完全分開（都用 shop_ 開頭）。

-- ---------- 資料表 ----------
create table if not exists public.shop_profiles (
  user_id uuid primary key default auth.uid(),
  name text not null default '' check (char_length(name) <= 30),   -- 遊戲 ID
  phone text not null default '' check (char_length(phone) <= 40),  -- 其他聯絡方式（Discord 等，可不填）
  home text not null default '' check (char_length(home) <= 60),    -- 家的座標
  updated_at timestamptz not null default now()
);

create table if not exists public.shop_admins (
  user_id uuid primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.shop_stores (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid(),
  name text not null check (char_length(name) between 1 and 40),
  intro text not null default '' check (char_length(intro) <= 300),
  kind text not null default '' check (char_length(kind) <= 20),
  photo text not null default '' check (char_length(photo) <= 500),
  hours text not null default '' check (char_length(hours) <= 80),
  address text not null default '' check (char_length(address) <= 120),   -- 店的座標，例如「主世界 120 64 -340」
  phone text not null default '' check (char_length(phone) <= 40),        -- 老闆的遊戲 ID／Discord
  pickup boolean not null default true,      -- 約時間當面交
  chest boolean not null default false,      -- 放取貨箱
  delivery boolean not null default false,   -- 送到買家的座標
  delivery_fee int not null default 0 check (delivery_fee between 0 and 100000),
  fee_cur text not null default 'diamond',
  paused boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'open', 'rejected', 'hidden')),
  created_at timestamptz not null default now()
);
create index if not exists shop_stores_owner on public.shop_stores (owner);

create table if not exists public.shop_products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.shop_stores (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  descr text not null default '' check (char_length(descr) <= 300),
  price int not null check (price between 0 and 10000000),
  cur text not null default 'diamond' check (cur in ('diamond', 'emerald', 'iron', 'gold', 'netherite', 'lapis', 'redstone', 'copper')),
  unit text not null default '' check (char_length(unit) <= 12),   -- 一份是多少，例如「1 組(64)」「1 盒」「1 次」
  photo text not null default '' check (char_length(photo) <= 500),
  category text not null default '' check (char_length(category) <= 20),
  stock int check (stock is null or stock >= 0),
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists shop_products_store on public.shop_products (store_id);
-- 委託（我出錢你幫我蓋建築、做紅石機器）和一般商品分開；委託要寫大概多久完成、材料誰出
alter table public.shop_products add column if not exists kind text not null default 'goods';
alter table public.shop_products add column if not exists eta text not null default '';
alter table public.shop_products add column if not exists mats text not null default '';
do $$ begin
  alter table public.shop_products add constraint shop_products_kind check (kind in ('goods', 'service'));
exception when duplicate_object then null; end $$;

create table if not exists public.shop_orders (
  id uuid primary key default gen_random_uuid(),
  no text not null default upper(substr(md5(random()::text), 1, 6)),
  store_id uuid not null references public.shop_stores (id) on delete cascade,
  buyer uuid not null,
  buyer_name text not null default '',
  buyer_phone text not null default '',
  items jsonb not null default '[]',
  subtotal int not null default 0,
  fee int not null default 0,
  total int not null default 0,
  totals jsonb not null default '{}',   -- 各種貨幣分開算，例如 {"diamond":12,"emerald":3}
  method text not null default 'pickup' check (method in ('pickup', 'chest', 'delivery')),
  address text not null default '',
  note text not null default '',
  status text not null default 'new' check (status in ('new', 'accepted', 'ready', 'done', 'cancelled')),
  reason text not null default '',
  log jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shop_orders_buyer on public.shop_orders (buyer, created_at desc);
create index if not exists shop_orders_store on public.shop_orders (store_id, created_at desc);

-- ---------- 小工具 ----------
create or replace function public.shop_is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.shop_admins where user_id = auth.uid());
$$;
create or replace function public.shop_owns(p_store uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.shop_stores where id = p_store and owner = auth.uid());
$$;

-- ---------- 權限（RLS）----------
alter table public.shop_profiles enable row level security;
alter table public.shop_admins enable row level security;
alter table public.shop_stores enable row level security;
alter table public.shop_products enable row level security;
alter table public.shop_orders enable row level security;

drop policy if exists shop_profiles_sel on public.shop_profiles;
create policy shop_profiles_sel on public.shop_profiles for select using (user_id = auth.uid());
drop policy if exists shop_profiles_ins on public.shop_profiles;
create policy shop_profiles_ins on public.shop_profiles for insert with check (user_id = auth.uid());
drop policy if exists shop_profiles_upd on public.shop_profiles;
create policy shop_profiles_upd on public.shop_profiles for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists shop_admins_sel on public.shop_admins;
create policy shop_admins_sel on public.shop_admins for select using (user_id = auth.uid());

-- 店家：開門的店大家看得到；自己的店、管理員都看得到。開店（新增）一定是「等審核」。
drop policy if exists shop_stores_sel on public.shop_stores;
create policy shop_stores_sel on public.shop_stores for select using (status = 'open' or owner = auth.uid() or public.shop_is_admin());
drop policy if exists shop_stores_ins on public.shop_stores;
create policy shop_stores_ins on public.shop_stores for insert with check (owner = auth.uid() and status = 'pending');
drop policy if exists shop_stores_upd on public.shop_stores;
create policy shop_stores_upd on public.shop_stores for update using (owner = auth.uid()) with check (owner = auth.uid());

-- 店家自己改資料時不能改審核狀態、不能換老闆（只有管理員的函式能改狀態）
create or replace function public.shop_stores_guard() returns trigger language plpgsql as $$
begin
  if current_setting('shop.admin_op', true) = '1' then return new; end if;
  new.status := old.status; new.owner := old.owner; new.created_at := old.created_at;
  return new;
end $$;
drop trigger if exists shop_stores_guard on public.shop_stores;
create trigger shop_stores_guard before update on public.shop_stores for each row execute function public.shop_stores_guard();

-- 商品：開門的店的商品大家看得到；只有店主能新增、修改、刪除
drop policy if exists shop_products_sel on public.shop_products;
create policy shop_products_sel on public.shop_products for select using (
  public.shop_owns(store_id) or public.shop_is_admin() or exists (select 1 from public.shop_stores s where s.id = store_id and s.status = 'open'));
drop policy if exists shop_products_ins on public.shop_products;
create policy shop_products_ins on public.shop_products for insert with check (public.shop_owns(store_id));
drop policy if exists shop_products_upd on public.shop_products;
create policy shop_products_upd on public.shop_products for update using (public.shop_owns(store_id)) with check (public.shop_owns(store_id));
drop policy if exists shop_products_del on public.shop_products;
create policy shop_products_del on public.shop_products for delete using (public.shop_owns(store_id));

-- 訂單：買家看自己的、店主看自己店的。新增和改狀態只能透過下面的函式（價格由伺服器算）
drop policy if exists shop_orders_sel on public.shop_orders;
create policy shop_orders_sel on public.shop_orders for select using (buyer = auth.uid() or public.shop_owns(store_id));

grant select, insert, update on public.shop_profiles to authenticated;
grant select on public.shop_admins to authenticated;
grant select, insert, update on public.shop_stores to authenticated;
grant select on public.shop_stores to anon;
grant select, insert, update, delete on public.shop_products to authenticated;
grant select on public.shop_products to anon;
grant select on public.shop_orders to authenticated;
revoke insert, update, delete on public.shop_orders from anon, authenticated;

-- ---------- 下單：價格、庫存都由伺服器檢查 ----------
create or replace function public.shop_place_order(p_store uuid, p_items jsonb, p_method text, p_address text, p_note text, p_name text, p_phone text)
returns public.shop_orders language plpgsql security definer set search_path = public as $$
declare s public.shop_stores; it jsonb; p public.shop_products; q int; arr jsonb := '[]'; sub int := 0; tot jsonb := '{}'; fee int := 0; o public.shop_orders;
begin
  if auth.uid() is null then raise exception '請先登入'; end if;
  select * into s from public.shop_stores where id = p_store;
  if s.id is null or s.status <> 'open' then raise exception '這家店目前沒有營業'; end if;
  if s.paused then raise exception '這家店暫停接單中'; end if;
  if p_method not in ('pickup', 'chest', 'delivery') then raise exception '交貨方式不對'; end if;
  if p_method = 'pickup' and not s.pickup then raise exception '這家店不能當面交'; end if;
  if p_method = 'chest' and not s.chest then raise exception '這家店沒有取貨箱'; end if;
  if p_method = 'delivery' and not s.delivery then raise exception '這家店不送貨'; end if;
  if p_method = 'delivery' and char_length(coalesce(p_address, '')) < 3 then raise exception '請填要送到哪裡的座標'; end if;
  if char_length(coalesce(p_name, '')) < 1 then raise exception '請填遊戲 ID'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception '購物車是空的'; end if;
  if jsonb_array_length(p_items) > 50 then raise exception '一次最多 50 項'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    q := greatest(1, least(99, coalesce((it->>'qty')::int, 1)));
    select * into p from public.shop_products where id = (it->>'id')::uuid and store_id = p_store for update;
    if p.id is null or not p.active then raise exception '有商品已經下架了，請重新整理'; end if;
    if p.stock is not null then
      if p.stock < q then raise exception '「%」只剩 % 個', p.name, p.stock; end if;
      update public.shop_products set stock = stock - q where id = p.id;
    end if;
    arr := arr || jsonb_build_object('id', p.id, 'name', p.name, 'cat', p.category, 'kind', p.kind, 'eta', p.eta, 'price', p.price, 'cur', p.cur, 'unit', p.unit, 'qty', q, 'photo', p.photo, 'note', left(coalesce(it->>'note', ''), 300), 'mats', left(coalesce(it->>'mats', ''), 10));
    sub := sub + p.price * q;
    tot := jsonb_set(tot, array[p.cur], to_jsonb(coalesce((tot->>p.cur)::int, 0) + p.price * q));
  end loop;
  if p_method = 'delivery' and s.delivery_fee > 0 then fee := s.delivery_fee; tot := jsonb_set(tot, array[s.fee_cur], to_jsonb(coalesce((tot->>s.fee_cur)::int, 0) + fee)); end if;
  insert into public.shop_orders (store_id, buyer, buyer_name, buyer_phone, items, subtotal, fee, total, totals, method, address, note, log)
  values (p_store, auth.uid(), left(p_name, 30), left(coalesce(p_phone, ''), 40), arr, sub, fee, sub + fee, tot,
          p_method, left(coalesce(p_address, ''), 120), left(coalesce(p_note, ''), 200),
          jsonb_build_array(jsonb_build_object('s', 'new', 't', now())))
  returning * into o;
  insert into public.shop_profiles (user_id, name, phone) values (auth.uid(), left(p_name, 30), left(coalesce(p_phone, ''), 40))
    on conflict (user_id) do update set name = excluded.name, phone = excluded.phone, updated_at = now();
  return o;
end $$;

-- ---------- 改訂單狀態：店主往下一步、買家在店家接單前可以取消 ----------
create or replace function public.shop_set_status(p_order uuid, p_status text, p_reason text default '')
returns public.shop_orders language plpgsql security definer set search_path = public as $$
declare o public.shop_orders; own boolean; ok boolean := false; it jsonb;
begin
  select * into o from public.shop_orders where id = p_order for update;
  if o.id is null then raise exception '找不到訂單'; end if;
  own := public.shop_owns(o.store_id);
  if own then
    ok := (o.status = 'new' and p_status in ('accepted', 'cancelled')) or (o.status = 'accepted' and p_status in ('ready', 'cancelled'))
       or (o.status = 'ready' and p_status in ('done', 'cancelled'));
  elsif o.buyer = auth.uid() then
    ok := o.status = 'new' and p_status = 'cancelled';
  end if;
  if not ok then raise exception '這張訂單現在不能改成這個狀態'; end if;
  if p_status = 'cancelled' then   -- 取消：庫存加回去
    for it in select * from jsonb_array_elements(o.items) loop
      update public.shop_products set stock = stock + coalesce((it->>'qty')::int, 0) where id = (it->>'id')::uuid and stock is not null;
    end loop;
  end if;
  update public.shop_orders set status = p_status, reason = left(coalesce(p_reason, ''), 100), updated_at = now(),
    log = log || jsonb_build_array(jsonb_build_object('s', p_status, 't', now(), 'by', case when own then 'store' else 'buyer' end))
  where id = p_order returning * into o;
  return o;
end $$;

-- ---------- 管理員 ----------
-- 還沒有管理員的時候，第一個按「我是管理員」的人就是管理員（之後就不能再搶）
create or replace function public.shop_admin_state() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('has_admin', exists (select 1 from public.shop_admins), 'me', exists (select 1 from public.shop_admins where user_id = auth.uid()));
$$;
create or replace function public.shop_claim_admin() returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception '請先登入'; end if;
  lock table public.shop_admins in exclusive mode;
  if exists (select 1 from public.shop_admins) then raise exception '已經有管理員了'; end if;
  insert into public.shop_admins (user_id) values (auth.uid());
  return true;
end $$;
create or replace function public.shop_admin_set(p_store uuid, p_status text) returns public.shop_stores language plpgsql security definer set search_path = public as $$
declare s public.shop_stores;
begin
  if not public.shop_is_admin() then raise exception '只有管理員可以審核'; end if;
  if p_status not in ('open', 'rejected', 'hidden', 'pending') then raise exception '狀態不對'; end if;
  perform set_config('shop.admin_op', '1', true);
  update public.shop_stores set status = p_status where id = p_store returning * into s;
  perform set_config('shop.admin_op', '0', true);
  return s;
end $$;

revoke all on function public.shop_place_order(uuid, jsonb, text, text, text, text, text) from public, anon;
revoke all on function public.shop_set_status(uuid, text, text) from public, anon;
revoke all on function public.shop_claim_admin() from public, anon;
revoke all on function public.shop_admin_set(uuid, text) from public, anon;
grant execute on function public.shop_place_order(uuid, jsonb, text, text, text, text, text) to authenticated;
grant execute on function public.shop_set_status(uuid, text, text) to authenticated;
grant execute on function public.shop_claim_admin() to authenticated;
grant execute on function public.shop_admin_set(uuid, text) to authenticated;
grant execute on function public.shop_admin_state() to authenticated, anon;
grant execute on function public.shop_is_admin() to authenticated, anon;
grant execute on function public.shop_owns(uuid) to authenticated, anon;

-- ---------- 即時更新：訂單一改，買家和店家的手機馬上看到 ----------
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shop_orders') then
    alter publication supabase_realtime add table public.shop_orders;
  end if;
exception when undefined_object then null; end $$;

-- ---------- 照片：放在 shop 這個資料夾，每個人只能放、刪自己的 ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shop', 'shop', true, 2097152, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/webp', 'image/png'];

drop policy if exists shop_photo_read on storage.objects;
create policy shop_photo_read on storage.objects for select using (bucket_id = 'shop');
drop policy if exists shop_photo_ins on storage.objects;
create policy shop_photo_ins on storage.objects for insert to authenticated with check (bucket_id = 'shop' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists shop_photo_del on storage.objects;
create policy shop_photo_del on storage.objects for delete to authenticated using (bucket_id = 'shop' and (storage.foldername(name))[1] = auth.uid()::text);
