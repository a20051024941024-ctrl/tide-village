-- 280 潮汐釣魚村 v1092：魚缸變成家具（作者：「魚缸變太亂」「我喜歡東西放了，身上的東西就越來越少的感覺」「魚缸我以後想變成傢俱」）。可以重複執行。
-- ・原本的「魚缸」（players.tank）改叫「魚簍」：釣到的魚都先放這裡。
-- ・家裡的魚缸家具：小魚缸（4 條）、方形魚缸 tank8（8 條）、大水族箱 tank15（15 條）。
-- ・走到魚缸前面「放魚」：魚從自己的魚簍搬進這個魚缸（魚簍就少一條）；「拿出來」就回到放的人的魚簍。
-- ・存在島主的 players.isle_tank：{"房子id:家具id": [魚, 魚…]}，每條魚多記一個 by（誰放的）。

alter table public.players add column if not exists isle_tank jsonb not null default '{}'::jsonb;

create or replace function public._furn(p text, out price integer, out rad numeric, out flat boolean) language plpgsql stable security definer set search_path = public as $$
declare d public.furn_designs;
begin
  if p ~ '^(gyb?|fe)_[a-z]{2,14}$' then
    rad := case p when 'fe_dragonboat' then 0.9 when 'fe_stall' then 0.9 else 0.45 end; flat := false;
    price := case when exists (select 1 from public.players where id = auth.uid() and p = any(owned)) then 0 end;
    return;
  end if;
  if p ~ '^gk[0-9]{1,9}$' then   -- 132 自己做的魚拓：只有做的人能擺，不用錢
    rad := 0.45; flat := false;
    price := case when exists (select 1 from public.gyotaku g where g.id = substr(p, 3)::integer and g.uid = auth.uid()) then 0 end;
    return;
  end if;
  if p ~ '^fz[0-9]{1,9}$' then
    select * into d from public.furn_designs where id = substr(p, 3)::integer;
    if d.id is null then return; end if;
    if d.base = 'paint' then rad := 0.45; flat := false; else select b.rad, b.flat into rad, flat from public._furn(d.base) b; end if;
    price := case when d.listed and (d.owner is null or d.owner = auth.uid()) then d.price end;
    return;
  end if;
  select v.price, v.rad, v.flat into price, rad, flat from (values
    ('bed',600,1.1,false),('dbed',1200,1.4,false),('bunk',1000,1.1,false),('sofa',800,1.2,false),('arm',400,0.6,false),('table',500,0.8,false),('chair',120,0.35,false),
    ('desk',450,0.7,false),('shelf',500,0.7,false),('ward',700,0.8,false),('lamp',200,0.3,false),('plant',150,0.4,false),('bigplant',300,0.5,false),('rug',250,1.2,true),
    ('tv',900,0.9,false),('fridge',800,0.5,false),('stove',700,0.5,false),('sink',500,0.6,false),('bath',1200,1.0,false),('toilet',400,0.4,false),('fire',1500,0.8,false),
    ('tank',1000,0.7,false),('tank8',2500,0.95,false),('tank15',6000,1.45,false),('piano',2500,0.9,false),('clock',600,0.3,false),
    ('kk_bed_single_A',650,1.0,false),('kk_bed_single_B',650,1.0,false),('kk_bed_double_A',1300,1.3,false),('kk_bed_double_B',1300,1.3,false),('kk_cabinet_small',300,0.4,false),('kk_cabinet_small_decorated',380,0.4,false),('kk_cabinet_medium',450,0.7,false),('kk_cabinet_medium_decorated',600,0.7,false),('kk_lamp_table',180,0.3,false),('kk_lamp_standing',260,0.35,false),('kk_couch',900,1.1,false),('kk_couch_pillows',1000,1.1,false),('kk_armchair',450,0.6,false),('kk_armchair_pillows',520,0.6,false),('kk_chair_A',140,0.35,false),('kk_chair_A_wood',140,0.35,false),('kk_chair_B_wood',160,0.35,false),('kk_chair_C',160,0.35,false),('kk_chair_stool_wood',90,0.3,false),('kk_table_low',350,0.9,false),('kk_table_small',250,0.4,false),('kk_table_medium',450,0.8,false),('kk_table_medium_long',600,1.1,false),('kk_rug_oval_A',260,1.1,true),('kk_rug_rectangle_A',240,1.1,true),('kk_rug_rectangle_stripes_A',280,1.1,true),('kk_rug_rectangle_stripes_B',280,1.1,true),('kk_cactus_small_A',120,0.25,false),('kk_cactus_small_B',120,0.25,false),('kk_cactus_medium_A',220,0.4,false),('kk_cactus_medium_B',220,0.4,false),
    ('vanity',600,0.6,false),('nightstand',200,0.35,false),('mirror',350,0.35,false),('beanbag',250,0.5,false),('cushion',80,0.35,false),('coffee',350,0.6,false),('trophy',500,0.45,false),('turtletank',1500,1.3,false),('baskinglamp',400,0.45,false),('turtlerock',250,0.5,false),('rodrack',400,0.5,false),('globe',300,0.3,false),('radio',250,0.3,false),('fan',200,0.3,false),('shoerack',300,0.5,false),('bar',900,0.9,false),('washer',700,0.45,false),('micro',250,0.35,false),('teaset',300,0.4,false),('cactus',100,0.3,false),('bonsai',400,0.35,false),('vase',150,0.3,false),('monstera',350,0.5,false)
  ) v(id, price, rad, flat) where v.id = p;
end $$;

create or replace function public._ftank_cap(p_owner uuid, p_key text) returns integer language plpgsql stable security definer set search_path = public as $$
declare isl jsonb; items jsonb; t text; hid integer := split_part(p_key, ':', 1)::integer; fid integer := split_part(p_key, ':', 2)::integer;
begin
  select island into isl from public.players where id = p_owner;
  items := public._isle_items(public._isle_upgrade(isl));
  select fu->>'t' into t from jsonb_array_elements(items) h, jsonb_array_elements(coalesce(h->'f', '[]'::jsonb)) fu
    where (h->>'id')::integer = hid and (fu->>'id')::integer = fid limit 1;
  return case t when 'tank' then 4 when 'tank8' then 8 when 'tank15' then 15 else 0 end;
end $$;
revoke all on function public._ftank_cap(uuid, text) from public, anon, authenticated;

create or replace function public.isle_tank_put(p_owner uuid, p_key text, p_t bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); e jsonb; m jsonb; cur jsonb; cap integer;
begin
  if p_owner is null then p_owner := pl.id; end if;
  if public._perm_rank(public._isle_perm(p_owner, pl.id)) < 2 then raise exception '要住在這座島才能放魚'; end if;
  if p_key !~ '^[0-9]{1,6}:[0-9]{1,6}$' then raise exception '找不到這個魚缸'; end if;
  cap := public._ftank_cap(p_owner, p_key); if cap = 0 then raise exception '找不到這個魚缸'; end if;
  select x into e from public.players p, jsonb_array_elements(p.tank) x where p.id = pl.id and (x->>'t')::bigint = p_t limit 1;
  if e is null then raise exception '魚簍裡找不到這條魚'; end if;
  if coalesce(pl.show, '[]'::jsonb) @> jsonb_build_array(p_t) then raise exception '這條魚在「我的海」裡，先把牠拿出來'; end if;
  select isle_tank into m from public.players where id = p_owner for update;
  m := coalesce(m, '{}'::jsonb); cur := coalesce(m->p_key, '[]'::jsonb);
  if jsonb_array_length(cur) >= cap then raise exception '這個魚缸放滿了（最多 % 條）', cap; end if;
  if not (m ? p_key) and (select count(*) from jsonb_object_keys(m)) >= 60 then raise exception '島上的魚缸太多了'; end if;
  update public.players set tank = (select coalesce(jsonb_agg(x order by i), '[]'::jsonb) from jsonb_array_elements(tank) with ordinality a(x, i) where (x->>'t')::bigint <> p_t), updated_at = now() where id = pl.id;
  m := jsonb_set(m, array[p_key], cur || jsonb_build_array(e || jsonb_build_object('by', pl.id)));
  update public.players set isle_tank = m, updated_at = now() where id = p_owner;
  return jsonb_build_object('ftank', m, 'player', (select to_jsonb(p) from public.players p where p.id = pl.id));
end $$;
revoke all on function public.isle_tank_put(uuid, text, bigint) from public, anon;
grant execute on function public.isle_tank_put(uuid, text, bigint) to authenticated;

create or replace function public.isle_tank_take(p_owner uuid, p_key text, p_t bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); e jsonb; m jsonb; cur jsonb; who uuid;
begin
  if p_owner is null then p_owner := pl.id; end if;
  if public._perm_rank(public._isle_perm(p_owner, pl.id)) < 2 then raise exception '要住在這座島才能拿魚'; end if;
  select isle_tank into m from public.players where id = p_owner for update;
  cur := coalesce(m->p_key, '[]'::jsonb);
  select x into e from jsonb_array_elements(cur) x where (x->>'t')::bigint = p_t limit 1;
  if e is null then raise exception '魚缸裡找不到這條魚'; end if;
  who := coalesce(nullif(e->>'by', '')::uuid, p_owner);
  if who <> pl.id and p_owner <> pl.id then raise exception '這條魚是別人放的，請他自己拿'; end if;
  cur := (select coalesce(jsonb_agg(x), '[]'::jsonb) from jsonb_array_elements(cur) x where (x->>'t')::bigint <> p_t);
  m := case when jsonb_array_length(cur) = 0 then m - p_key else jsonb_set(m, array[p_key], cur) end;
  update public.players set isle_tank = m, updated_at = now() where id = p_owner;
  update public.players set tank = jsonb_build_array(e - 'by') || tank, updated_at = now() where id = who;
  return jsonb_build_object('ftank', m, 'player', (select to_jsonb(p) from public.players p where p.id = pl.id));
end $$;
revoke all on function public.isle_tank_take(uuid, text, bigint) from public, anon;
grant execute on function public.isle_tank_take(uuid, text, bigint) to authenticated;

create or replace function public.visit_isle(p_id uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('nickname', nickname, 'island', island, 'likes', likes, 'tank', public._show_tank(tank, show), 'show', show, 'land', isle_land, 'tiles', isle_tiles,
    'bag', case when public._isle_perm(p_id, auth.uid()) is not null then coalesce(isle_bag, '{}'::jsonb) end, 'plush', isle_plush, 'ftank', isle_tank) from public.players where id = p_id $$;

notify pgrst, 'reload schema';
select '魚缸變成家具 🐠' as result;
