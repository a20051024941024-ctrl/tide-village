-- 309 價錢調整（v1137，2026-12-17）：可以重複執行
-- 玩家說「釣魚錢太少、釣竿太貴」。作者說「做」。
--   1. 常見魚的基本賣價 10 → 15（稀有 60、傳說 400 不變）。訂單板算獎勵用的價值也跟著改，不然訂單會變得不划算。
--   2. 商店賣的四支專用竿降價：手竿 500 → 300；路亞軟竿、磯釣硬竿、遠投竿 800 → 500。黃金王者竿 12000 不變。
--   3. 專用竿升級的金幣：800／2000／4500／9000 → 500／1400／3200／6500（要交的魚不變）。
-- 已經買過、升過的不退差價。停賣舊竿的價錢沒有動（本來就不能買）。
-- 這份排在最後面：015、208、255 重跑之後還是會被這份蓋成新的價錢。之後要再調價，改這一份或開新的一份，不要回去改 015／208／255。

create or replace function public._fish_price(sp public.fish_species, w numeric) returns integer language sql immutable as $$
  select round((case sp.rarity when '常見' then 15 when '稀有' then 60 else 400 end)
    * (1 + 1.5 * least(1, greatest(0, (w - sp.min_w) / greatest(0.01, sp.max_w - sp.min_w))))
    * (case when public._undersized(sp, w) then 0.5 else 1 end))::integer $$;

create or replace function public._ord_fish(p_id text, p_n integer, p_frac numeric) returns jsonb language sql stable as $$
  select jsonb_build_object('k', 'fish', 'f', sp.id, 'n', p_n,
    'minw', case when p_frac > 0 then round(sp.min_w + (sp.max_w - sp.min_w) * p_frac, 2) else 0 end,
    'v', round((case sp.rarity when '常見' then 15 when '稀有' then 60 else 400 end) * (1 + 1.5 * (case when p_frac > 0 then p_frac else 0.4 end)) * p_n))
  from public.fish_species sp where sp.id = p_id $$;

create or replace function public._rod_price(p text) returns integer language sql immutable as $$
  select case p when 'bamboo' then 0 when 'r_pole' then 300 when 'r_lure' then 500 when 'r_iso' then 500 when 'r_surf' then 500 when 'king' then 12000
                -- 停賣的舊竿：只能換上（已經有的），不能再買（buy_rod 會擋）
                when 'carbon' then 400 when 'lure' then 1200 when 'deep' then 2500 when 'moon' then 5000
                when 'pole_bamboo' then 300 when 'pole_carbon' then 1800 when 'surf_basic' then 900 when 'surf_pro' then 4000
                when 'iso_basic' then 1000 when 'iso_pro' then 4500 else null end $$;

create or replace function public.rod_upgrade(p_rod text) returns jsonb language plpgsql security definer set search_path = public as $$
declare pl public.players := public._me(); cfg jsonb := public._fishcfg(); lv integer; c integer; n integer; r text; use text[];
begin
  if p_rod not in ('r_lure', 'r_iso', 'r_surf', 'r_pole') then raise exception '這支釣竿不能升級'; end if;
  select * into pl from public.players where id = pl.id for update;
  if not (p_rod = any(pl.rods)) then raise exception '你還沒有這支釣竿'; end if;
  lv := coalesce((pl.rod_lv->>p_rod)::int, 1);
  if lv >= 5 then raise exception '已經是最高的 5 級了'; end if;
  c := (array[500, 1400, 3200, 6500])[lv]; n := (array[3, 2, 4, 1])[lv]; r := (array['常見', '稀有', '稀有', '傳說'])[lv];
  if pl.coins < c then raise exception '金幣不夠'; end if;
  select array_agg(t) into use from (
    select x->>'t' as t from jsonb_array_elements(coalesce(pl.tank, '[]'::jsonb)) x
    where coalesce(cfg->'fish'->(x->>'f')->>'r', (select rarity from public.fish_species where id = x->>'f'), '常見') = r
      and not coalesce((cfg->'fish'->(x->>'f')->>'v')::boolean, false) and not coalesce((x->>'k')::boolean, false)
      and not exists (select 1 from jsonb_array_elements(coalesce(pl.show, '[]'::jsonb)) s where s #>> '{}' = x->>'t')
    order by (x->>'w')::numeric limit n) q;
  if coalesce(array_length(use, 1), 0) < n then raise exception '魚不夠：要 % 條%的魚（收藏、展示中的不算）', n, r; end if;
  update public.players set coins = coins - c,
    tank = coalesce((select jsonb_agg(x) from jsonb_array_elements(tank) x where not (x->>'t' = any(use))), '[]'::jsonb),
    rod_lv = jsonb_set(coalesce(rod_lv, '{}'::jsonb), array[p_rod], to_jsonb(lv + 1)), updated_at = now()
  where id = pl.id returning * into pl;
  return jsonb_build_object('player', to_jsonb(pl), 'used', to_jsonb(use), 'lv', lv + 1);
end $$;
