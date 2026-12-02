-- 282 出海：小舢舨、探險船、翻船／沒油被拖回港、阿嬤的航海日誌（四章）獎勵。可以重複執行。
alter table public.players add column if not exists boats text[] not null default '{}';
alter table public.players add column if not exists story int not null default 0;

-- 船行：第一艘改成小舢舨 500；最後一艘探險船 30000（能去深海浮台）。獨木舟留著當另一種樣子。
create or replace function public.buy_boat(p_kind text) returns public.players language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); price int;
begin
  price := case p_kind when 'sampan' then 500 when 'solo' then 800 when 'duo' then 2500 when 'quad' then 8000 when 'explorer' then 30000 else null end;
  if price is null then raise exception '沒有這種船'; end if;
  if p_kind = any(pl.boats) then return pl; end if;
  if pl.coins < price then raise exception '金幣不夠'; end if;
  update public.players set coins = coins - price, boats = array_append(boats, p_kind), updated_at = now() where id = pl.id returning * into pl;
  return pl;
end $$;
revoke all on function public.buy_boat(text) from public, anon;
grant execute on function public.buy_boat(text) to authenticated;

-- 出事了：翻船（p_lose = true）把這趟出海釣到的魚（p_since 之後）全部拿掉；沒油被拖回港只扣錢。
-- 拖船費最多 300；p_since 只能是最近 3 小時內，不會動到以前的魚。
create or replace function public.boat_mishap(p_since bigint, p_fee int, p_lose boolean) returns public.players language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); lim bigint := (extract(epoch from now()) * 1000)::bigint - 3 * 3600 * 1000; s bigint := greatest(coalesce(p_since, 0), lim); fee int := least(greatest(coalesce(p_fee, 0), 0), 300);
begin
  update public.players set
    tank = case when p_lose then (select coalesce(jsonb_agg(e order by i), '[]'::jsonb) from jsonb_array_elements(tank) with ordinality x(e, i) where (e->>'t')::bigint < s) else tank end,
    show = case when p_lose then (select coalesce(jsonb_agg(v), '[]'::jsonb) from jsonb_array_elements(show) v where v::bigint < s) else show end,
    coins = greatest(0, coins - fee),
    updated_at = now()
  where id = pl.id returning * into pl;
  return pl;
end $$;
revoke all on function public.boat_mishap(bigint, int, boolean) from public, anon;
grant execute on function public.boat_mishap(bigint, int, boolean) to authenticated;

-- 阿嬤的航海日誌：每一章完成領一次獎勵（第 1～4 章：1000、3000、5000、10000），一定要照順序。
create or replace function public.story_claim(p_ch int) returns public.players language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); amt int;
begin
  if p_ch is null or p_ch < 1 or p_ch > 4 then raise exception '沒有這一章'; end if;
  if p_ch <= pl.story then return pl; end if;
  if p_ch <> pl.story + 1 then raise exception '要照順序'; end if;
  amt := case p_ch when 1 then 1000 when 2 then 3000 when 3 then 5000 else 10000 end;
  update public.players set story = p_ch, coins = coins + amt, updated_at = now() where id = pl.id returning * into pl;
  return pl;
end $$;
revoke all on function public.story_claim(int) from public, anon;
grant execute on function public.story_claim(int) to authenticated;

select '出海設定完成 🛶' as result;
