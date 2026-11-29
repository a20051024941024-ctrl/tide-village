-- 潮汐釣魚村 v1046：淡水漁人碼頭的店和老釣客阿伯的請求（可以重複執行）
-- 1. 淡水限定小吃三道（淡水魚丸湯、淡水阿給、酥炸魚酥）：只能在淡水的攤子用 buy_dish 買（價錢＝value×2.5，跟食堂一樣一天最多 6 道），不能自己做。吃了有加成。
-- 2. _fishcfg 再包一次（照 276）：淡水釣點＋三道小吃的加成。
-- 3. 老釣客阿伯的請求：交 3 條烏魚（魚缸裡、不是收藏或展示的）→ 🪙600，台灣時間每天一次。

-- 隱藏料理：美雲姨的私房魚湯（2 條黑鯛），要先拿到 rcp_meisp 才能做；食堂不賣
create or replace function public._recipe(p text, out fish text, out need integer, out value integer) language sql immutable as $$
  select v.fish, v.need, v.value from (values
    ('saba', 'mackerel',  1,  40), ('tai',  'moonbream', 1, 160), ('ayu',  'ayu',       1,  30), ('suzuki','perch',    1,  35),
    ('mori', '*common',   3, 120), ('tako', 'octopus',   1, 110), ('ikayaki','ika',     1,  60), ('sumi', 'cuttle',    1, 130),
    ('sanbei','squid',    2,  55), ('toro', 'tuna',      1, 900), ('unadon','eel',      1, 150), ('fugu', 'puffer',    1, 140),
    ('tilapia','tilapia', 1,  30), ('ebi',  'prawn',     3,  75), ('meisp', 'blackbream', 2, 520),
    ('tsfball', 'mullet', 2, 70), ('tsagei', '*common', 2, 80), ('tsyusu', 'terapon', 2, 60)
  ) v(r, fish, need, value) where v.r = p $$;

create or replace function public.cook(p_recipe text, p_ts bigint[], p_quality integer) returns public.players language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); rc record; ok integer; ts bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  select * into rc from public._recipe(p_recipe);
  if rc.value is null then raise exception '沒有這道料理'; end if;
  if p_recipe = 'meisp' and not ('rcp_meisp' = any(coalesce(pl.owned, '{}'))) then raise exception '這道菜美雲姨還沒教你'; end if;
  if p_recipe like 'ts%' then raise exception '這是淡水的攤子才買得到的'; end if;
  if coalesce(array_length(p_ts, 1), 0) <> rc.need or (select count(distinct x) from unnest(p_ts) x) <> rc.need then raise exception '食材不對'; end if;
  if pl.last_cook_at is not null and now() - pl.last_cook_at < interval '3 seconds' then raise exception '做太快了'; end if;
  if pl.cook_day = (now() at time zone 'Asia/Taipei')::date and pl.cook_count >= 150 then raise exception '今天做太多了'; end if;
  select count(*) into ok from jsonb_array_elements(pl.tank) e join public.fish_species sp on sp.id = e->>'f'
   where (e->>'t')::bigint = any(p_ts) and not (pl.show @> jsonb_build_array(e->'t'))
     and (case when rc.fish = '*common' then sp.rarity = '常見' else sp.id = rc.fish end);
  if ok <> rc.need then raise exception '食材不對'; end if;
  update public.players set
    tank = (select coalesce(jsonb_agg(e order by i), '[]'::jsonb) from jsonb_array_elements(tank) with ordinality x(e, i) where not ((e->>'t')::bigint = any(p_ts))),
    dishes = (select coalesce(jsonb_agg(e), '[]'::jsonb) from (select e from jsonb_array_elements(jsonb_build_array(jsonb_build_object('r', p_recipe, 'q', least(3, greatest(1, coalesce(p_quality, 1))), 't', ts)) || dishes) e limit 100) s),
    cook_count = case when cook_day = (now() at time zone 'Asia/Taipei')::date then cook_count + 1 else 1 end,
    cook_day = (now() at time zone 'Asia/Taipei')::date,
    last_cook_at = now(), updated_at = now()
  where id = pl.id returning * into pl;
  return pl;
end $$;

create or replace function public._fishcfg() returns jsonb language sql immutable as $f$
  select jsonb_set(jsonb_set(jsonb_set(b, '{spots,tamsui}', '{"x": -3000, "z": -1.6, "dx": 0, "dz": 1, "lb": 1,
             "fish": ["tilapia","mullet","blackbream","terapon","whiting","seabass","hairtail","milkfish","scat","mudcrab","mangsnapper","barramundi","amberjack","tarpon"]}'::jsonb),
           '{sea}', case when (b->'sea') ? 'tamsui' then b->'sea' else (b->'sea') || '["tamsui"]'::jsonb end),
           '{buffs}', coalesce(b->'buffs', '{}'::jsonb) || '{"tsfball": {"rare": 1.15, "legend": 1, "casts": 6}, "tsagei": {"rare": 1, "legend": 1.2, "casts": 6}, "tsyusu": {"rare": 1.25, "legend": 1, "casts": 6}}'::jsonb)
  from (select public._fishcfg_w275() as b) s
$f$;

alter table public.players add column if not exists tsu_q_day date;

create or replace function public.tsu_quest(p_ts bigint[]) returns public.players language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); d date := (now() at time zone 'Asia/Taipei')::date; ok integer;
begin
  select * into pl from public.players where id = pl.id for update;
  if pl.tsu_q_day = d then raise exception '阿伯今天已經收過了，明天再來'; end if;
  if coalesce(array_length(p_ts, 1), 0) <> 3 or (select count(distinct x) from unnest(p_ts) x) <> 3 then raise exception '要 3 條烏魚'; end if;
  select count(*) into ok from jsonb_array_elements(pl.tank) e
    where (e->>'t')::bigint = any(p_ts) and e->>'f' = 'mullet' and not (coalesce(pl.show, '[]'::jsonb) @> jsonb_build_array(e->'t'));
  if ok <> 3 then raise exception '要 3 條烏魚'; end if;
  update public.players set tank = (select coalesce(jsonb_agg(e order by i), '[]'::jsonb) from jsonb_array_elements(tank) with ordinality x(e, i) where not ((e->>'t')::bigint = any(p_ts))),
    coins = coins + 600, earned = earned + 600, tsu_q_day = d, updated_at = now()
  where id = pl.id returning * into pl;
  return pl;
end $$;

do $$ begin
  execute 'revoke all on function public.tsu_quest(bigint[]) from public, anon';
  execute 'grant execute on function public.tsu_quest(bigint[]) to authenticated';
  execute 'revoke all on function public.cook(text,bigint[],integer) from public, anon';
  execute 'grant execute on function public.cook(text,bigint[],integer) to authenticated';
end $$;

select '淡水的店和阿伯的請求設定完成 🍢' as result;
