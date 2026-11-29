-- 潮汐釣魚村 v1053：博物館每日門票分紅（可以重複執行）
-- 作者 11/29 看到挖化石博物館的廣告：「博物館、水族館是不是也要變成這樣」→ 展示缸有星星、會有遊客來看；
-- 你捐過的魚越多，每天可以跟館長領一次門票分紅：每捐過 1 種 🪙10，最多 🪙600。台北時間一天一次。
alter table public.players add column if not exists mz_day date;

create or replace function public.museum_daily() returns public.players language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); d date := (now() at time zone 'Asia/Taipei')::date; n integer; c integer;
begin
  select * into pl from public.players where id = pl.id for update;
  if pl.mz_day = d then raise exception '今天的門票分紅領過了，明天再來'; end if;
  select count(*) into n from public.museum_mine where owner = pl.id;
  if n < 1 then raise exception '先捐一條魚給博物館，才有門票分紅'; end if;
  c := least(600, n * 10);
  update public.players set coins = coins + c, earned = earned + c, mz_day = d, updated_at = now() where id = pl.id returning * into pl;
  return pl;
end $$;

do $$ begin
  execute 'revoke all on function public.museum_daily() from public, anon';
  execute 'grant execute on function public.museum_daily() to authenticated';
end $$;

select '博物館門票分紅設定完成 🏛️' as result;
