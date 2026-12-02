-- 293 伺服器市集：之前還在「等審核」的店全部直接開門；刪掉 Claude 測試用的那間店
-- （也包含 292 的內容：開店不用申請。可以重複貼上執行。）
alter table public.shop_stores alter column status set default 'open';
drop policy if exists shop_stores_ins on public.shop_stores;
create policy shop_stores_ins on public.shop_stores for insert with check (owner = auth.uid() and status in ('open', 'pending'));
delete from public.shop_stores where name = '測試店（請按不通過）';
do $$ begin
  perform set_config('shop.admin_op', '1', true);   -- 店家不能自己改狀態的保護鎖，這裡先打開
  update public.shop_stores set status = 'open' where status = 'pending';
  perform set_config('shop.admin_op', '0', true);
end $$;
