-- 291 伺服器市集：價格可以用任何東西付（不只鑽石、綠寶石那幾種），例如「鞘翅」「橡木原木」
-- 可以重複貼上執行，不會刪資料。
alter table public.shop_products drop constraint if exists shop_products_cur_check;
do $$ begin
  alter table public.shop_products add constraint shop_products_cur_len check (char_length(cur) between 1 and 20);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.shop_stores add constraint shop_stores_fee_cur_len check (char_length(fee_cur) between 1 and 20);
exception when duplicate_object then null; end $$;
