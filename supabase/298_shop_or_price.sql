-- 298 伺服器市集：一個商品可以有好幾種付法（例如 15 新台幣 或 3 鑽石 或 1 鞘翅），買家結帳時自己選
-- 可以重複貼上執行，不會刪資料。
alter table public.shop_products add column if not exists alts jsonb not null default '[]';
do $$ begin
  alter table public.shop_products add constraint shop_products_alts check (jsonb_typeof(alts) = 'array' and jsonb_array_length(alts) <= 3);
exception when duplicate_object then null; end $$;
create or replace function public.shop_place_order(p_store uuid, p_items jsonb, p_method text, p_address text, p_note text, p_name text, p_phone text)
returns public.shop_orders language plpgsql security definer set search_path = public as $$
declare s public.shop_stores; it jsonb; p public.shop_products; q int; pr int; cu text; pi int; arr jsonb := '[]'; sub int := 0; tot jsonb := '{}'; fee int := 0; o public.shop_orders;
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
    q := greatest(1, least(999, coalesce((it->>'qty')::int, 1)));
    select * into p from public.shop_products where id = (it->>'id')::uuid and store_id = p_store for update;
    if p.id is null or not p.active then raise exception '有商品已經下架了，請重新整理'; end if;
    if p.stock is not null then
      if p.stock < q then raise exception '「%」只剩 % 個', p.name, p.stock; end if;
      update public.shop_products set stock = stock - q where id = p.id;
    end if;
    pi := coalesce((it->>'pay')::int, 0); pr := p.price; cu := p.cur;   -- 買家選「或」的哪一種付法（0 是第一個價格）
    if pi > 0 and jsonb_typeof(p.alts) = 'array' and pi <= jsonb_array_length(p.alts) then
      pr := greatest(0, coalesce((p.alts->(pi - 1)->>'price')::int, p.price)); cu := left(coalesce(p.alts->(pi - 1)->>'cur', p.cur), 20);
    end if;
    arr := arr || jsonb_build_object('id', p.id, 'name', p.name, 'cat', p.category, 'kind', p.kind, 'eta', p.eta, 'price', pr, 'cur', cu, 'pay', pi, 'unit', p.unit, 'qty', q, 'photo', p.photo, 'note', left(coalesce(it->>'note', ''), 300), 'mats', left(coalesce(it->>'mats', ''), 10));
    sub := sub + pr * q;
    tot := jsonb_set(tot, array[cu], to_jsonb(coalesce((tot->>cu)::int, 0) + pr * q));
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
