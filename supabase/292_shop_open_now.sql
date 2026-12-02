-- 292 伺服器市集：開店不用申請，按了就直接開門（管理員還是可以下架）
-- 可以重複貼上執行，不會刪資料。
alter table public.shop_stores alter column status set default 'open';
drop policy if exists shop_stores_ins on public.shop_stores;
create policy shop_stores_ins on public.shop_stores for insert with check (owner = auth.uid() and status in ('open', 'pending'));
