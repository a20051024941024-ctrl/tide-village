-- 潮汐釣魚村 v1031：村民的隱藏支線（可以重複執行）
-- 幫同一個村民（村長阿土伯、漁夫老王、食堂美雲姨）完成 5 次每日請求，他就會開一條自己的支線：3 段，每段拿一條指定的魚給他。
-- 做完拿專屬的東西：老王 → 舊竹竿造型 rs_oldwang；美雲姨 → 隱藏料理「美雲姨的私房魚湯」meisp；阿土伯 → 村長的老草帽 k3v_hat_straw_echief。
-- 東西都在伺服器發，魚也在伺服器從魚缸扣（跟每日請求一樣），用戶端只負責畫畫面。

create table if not exists public.npc_side (
  uid uuid not null references auth.users(id) on delete cascade,
  who text not null,
  helped integer not null default 0,
  step integer not null default 0,
  primary key (uid, who)
);
alter table public.npc_side enable row level security;
revoke all on public.npc_side from anon, authenticated;

-- 每段要的魚：(who, step) → fish, n
create or replace function public._side_need(p_who text, p_step integer, out fish text, out n integer) language sql immutable as $$
  select v.fish, v.n from (values
    ('wang', 0, 'mackerel', 1), ('wang', 1, 'blackbream', 1), ('wang', 2, 'hairtail', 1),
    ('mei', 0, 'horsemack', 2), ('mei', 1, 'madai', 1), ('mei', 2, 'blackbream', 1),
    ('chief', 0, 'perch', 1), ('chief', 1, 'seabass', 1), ('chief', 2, 'mahi', 1)
  ) v(who, st, fish, n) where v.who = p_who and v.st = p_step $$;

-- 每日請求完成時，幫忙次數 +1（complete_quest 照 010，最後多記一筆）
create or replace function public.complete_quest(p_idx integer, p_ts bigint[]) returns public.players language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); d date := (now() at time zone 'Asia/Taipei')::date; q record; ok integer;
begin
  select * into q from public._quests(d) x where x.i = p_idx;
  if not found then raise exception '沒有這個任務'; end if;
  if pl.quest_day = d and p_idx = any(pl.quest_done) then raise exception '這個任務今天已經完成了'; end if;
  if coalesce(array_length(p_ts, 1), 0) <> q.n or (select count(distinct x) from unnest(p_ts) x) <> q.n then raise exception '交的東西不對'; end if;
  if q.kind = 'fish' then
    select count(*) into ok from jsonb_array_elements(pl.tank) e
      where (e->>'t')::bigint = any(p_ts) and e->>'f' = q.target and (e->>'w')::numeric >= q.minw and not (pl.show @> jsonb_build_array(e->'t'));
    if ok <> q.n then raise exception '交的東西不對'; end if;
    update public.players set tank = (select coalesce(jsonb_agg(e order by i), '[]'::jsonb) from jsonb_array_elements(tank) with ordinality x(e, i) where not ((e->>'t')::bigint = any(p_ts))) where id = pl.id;
  else
    select count(*) into ok from jsonb_array_elements(pl.dishes) e where (e->>'t')::bigint = any(p_ts) and e->>'r' = q.target;
    if ok <> q.n then raise exception '交的東西不對'; end if;
    update public.players set dishes = (select coalesce(jsonb_agg(e order by i), '[]'::jsonb) from jsonb_array_elements(dishes) with ordinality x(e, i) where not ((e->>'t')::bigint = any(p_ts))) where id = pl.id;
  end if;
  update public.players set coins = coins + q.reward, earned = earned + q.reward,
    quest_done = case when quest_day = d then array_append(quest_done, p_idx) else array[p_idx] end, quest_day = d, updated_at = now()
  where id = pl.id returning * into pl;
  insert into public.npc_side(uid, who, helped) values (auth.uid(), q.who, 1)
    on conflict (uid, who) do update set helped = public.npc_side.helped + 1;
  return pl;
end $$;

create or replace function public.side_status() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then return '{}'::jsonb; end if;
  return coalesce((select jsonb_object_agg(who, jsonb_build_object('h', helped, 's', step)) from public.npc_side where uid = auth.uid()), '{}'::jsonb);
end $$;

-- 交支線的魚：要幫過 5 次、照順序；第 3 段交完就發東西
create or replace function public.side_give(p_who text, p_ts bigint[]) returns public.players language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); r public.npc_side; nd record; ok integer; give text[];
begin
  select * into r from public.npc_side where uid = auth.uid() and who = p_who for update;
  if not found or r.helped < 5 then raise exception '他還沒有話要跟你說'; end if;
  if r.step >= 3 then raise exception '這條支線已經做完了'; end if;
  select * into nd from public._side_need(p_who, r.step);
  if nd.fish is null then raise exception '沒有這段'; end if;
  if coalesce(array_length(p_ts, 1), 0) <> nd.n or (select count(distinct x) from unnest(p_ts) x) <> nd.n then raise exception '交的東西不對'; end if;
  select count(*) into ok from jsonb_array_elements(pl.tank) e
    where (e->>'t')::bigint = any(p_ts) and e->>'f' = nd.fish and not (pl.show @> jsonb_build_array(e->'t'));
  if ok <> nd.n then raise exception '交的東西不對'; end if;
  update public.players set tank = (select coalesce(jsonb_agg(e order by i), '[]'::jsonb) from jsonb_array_elements(tank) with ordinality x(e, i) where not ((e->>'t')::bigint = any(p_ts))), updated_at = now()
    where id = pl.id returning * into pl;
  update public.npc_side set step = step + 1 where uid = auth.uid() and who = p_who;
  if r.step + 1 = 3 then
    give := case p_who when 'wang' then array['rs_oldwang'] when 'mei' then array['rcp_meisp'] when 'chief' then array['k3_hat_straw', 'k3v_hat_straw_echief'] else array[]::text[] end;
    update public.players set owned = coalesce(owned, '{}') || array(select v from unnest(give) v where not v = any(coalesce(owned, '{}'))),
      coins = coins + case when p_who = 'mei' then 0 else 600 end, earned = earned + case when p_who = 'mei' then 0 else 600 end, updated_at = now()
      where id = pl.id returning * into pl;
  end if;
  return pl;
end $$;

-- 隱藏料理：美雲姨的私房魚湯（2 條黑鯛），要先拿到 rcp_meisp 才能做；食堂不賣
create or replace function public._recipe(p text, out fish text, out need integer, out value integer) language sql immutable as $$
  select v.fish, v.need, v.value from (values
    ('saba', 'mackerel',  1,  40), ('tai',  'moonbream', 1, 160), ('ayu',  'ayu',       1,  30), ('suzuki','perch',    1,  35),
    ('mori', '*common',   3, 120), ('tako', 'octopus',   1, 110), ('ikayaki','ika',     1,  60), ('sumi', 'cuttle',    1, 130),
    ('sanbei','squid',    2,  55), ('toro', 'tuna',      1, 900), ('unadon','eel',      1, 150), ('fugu', 'puffer',    1, 140),
    ('tilapia','tilapia', 1,  30), ('ebi',  'prawn',     3,  75), ('meisp', 'blackbream', 2, 520)
  ) v(r, fish, need, value) where v.r = p $$;

create or replace function public.cook(p_recipe text, p_ts bigint[], p_quality integer) returns public.players language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); rc record; ok integer; ts bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  select * into rc from public._recipe(p_recipe);
  if rc.value is null then raise exception '沒有這道料理'; end if;
  if p_recipe = 'meisp' and not ('rcp_meisp' = any(coalesce(pl.owned, '{}'))) then raise exception '這道菜美雲姨還沒教你'; end if;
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

create or replace function public.buy_dish(p_recipe text) returns public.players language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); rc record; price integer; today date := (now() at time zone 'Asia/Taipei')::date; n integer; ts bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if p_recipe = 'meisp' then raise exception '這道是美雲姨的私房菜，不賣'; end if;
  select * into rc from public._recipe(p_recipe);
  if rc.value is null then raise exception '沒有這道料理'; end if;
  price := round(rc.value * 2.5);
  n := case when pl.dish_buy_day = today then pl.dish_buy_n else 0 end;
  if n >= 6 then raise exception '今天買太多了，明天再來（一天最多 6 道）'; end if;
  if jsonb_array_length(coalesce(pl.dishes, '[]'::jsonb)) >= 100 then raise exception '料理放不下了'; end if;
  if pl.coins < price then raise exception '金幣不夠'; end if;
  update public.players set coins = coins - price,
    dishes = jsonb_build_array(jsonb_build_object('r', p_recipe, 'q', 1, 't', ts)) || coalesce(dishes, '[]'::jsonb),
    dish_buy_day = today, dish_buy_n = n + 1, updated_at = now()
  where id = pl.id returning * into pl;
  return pl;
end $$;

do $$ declare f text; begin
  foreach f in array array['complete_quest(integer,bigint[])', 'side_status()', 'side_give(text,bigint[])', 'cook(text,bigint[],integer)', 'buy_dish(text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  execute 'revoke all on function public._side_need(text,integer) from public, anon, authenticated';
end $$;

select '村民隱藏支線設定完成 🤫' as result;
