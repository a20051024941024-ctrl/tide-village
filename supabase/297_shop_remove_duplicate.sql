-- 297 伺服器市集：刪掉重複的那間空的「新城市交易所」（沒有商品、沒有訂單才會刪）；以後一個帳號只能開一間店
-- 可以重複貼上執行。
delete from public.shop_stores s where s.id = 'b0f000f1-5a22-4d29-8c0e-92e80ef08ac5'
  and not exists (select 1 from public.shop_products p where p.store_id = s.id)
  and not exists (select 1 from public.shop_orders o where o.store_id = s.id);
drop policy if exists shop_stores_ins on public.shop_stores;
create policy shop_stores_ins on public.shop_stores for insert with check (owner = auth.uid() and status in ('open', 'pending')
  and not exists (select 1 from public.shop_stores x where x.owner = auth.uid()));
select name as "店", count(*) as "幾間" from public.shop_stores group by name;
