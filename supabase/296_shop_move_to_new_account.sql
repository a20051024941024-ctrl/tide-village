-- 296 伺服器市集：把「新城市交易所」、管理員、訂單、委託從舊帳號搬到現在用的帳號
-- 舊帳號：第一次開店的那個瀏覽器；新帳號：「我 → 帳號代碼」顯示的那串
-- 可以重複貼上執行（搬過就不會再動）。
do $$
declare old uuid := '3a78e97d-a40b-48d4-804c-3ca9a5516993';
        nw  uuid := '9e286593-8b7a-4214-ad63-faf0fb01c45f';
begin
  perform set_config('shop.admin_op', '1', true);   -- 店家不能自己換老闆的保護鎖，這裡先打開
  update public.shop_stores set owner = nw where owner = old;
  perform set_config('shop.admin_op', '0', true);
  delete from public.shop_admins where user_id <> nw;
  insert into public.shop_admins (user_id) values (nw) on conflict do nothing;
  update public.shop_orders set buyer = nw where buyer = old;
  if to_regclass('public.shop_requests') is not null then
    perform set_config('shop.req_op', '1', true);
    update public.shop_requests set owner = nw where owner = old;
    update public.shop_requests set taker = nw where taker = old;
    perform set_config('shop.req_op', '0', true);
    update public.shop_offers set user_id = nw where user_id = old and not exists (select 1 from public.shop_offers o2 where o2.req_id = shop_offers.req_id and o2.user_id = nw);
  end if;
end $$;
select name as "店", owner = '9e286593-8b7a-4214-ad63-faf0fb01c45f' as "搬好了" from public.shop_stores;
