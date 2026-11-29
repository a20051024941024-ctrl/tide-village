-- 潮汐釣魚村 v1032：阿土伯支線的獎勵改成新的帽子款式「村長的老草帽」k3_hat_oldstraw（程式做的帽子，不是草帽換色）（可以重複執行）
-- _k3_price 對 k3_hat_oldstraw 回傳 null，所以買不到，只能做完支線拿到。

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
    give := case p_who when 'wang' then array['rs_oldwang'] when 'mei' then array['rcp_meisp'] when 'chief' then array['k3_hat_oldstraw'] else array[]::text[] end;
    update public.players set owned = coalesce(owned, '{}') || array(select v from unnest(give) v where not v = any(coalesce(owned, '{}'))),
      coins = coins + case when p_who = 'mei' then 0 else 600 end, earned = earned + case when p_who = 'mei' then 0 else 600 end, updated_at = now()
      where id = pl.id returning * into pl;
  end if;
  return pl;
end $$;

update public.players p set owned = array_append(owned, 'k3_hat_oldstraw') from public.npc_side s where s.uid = p.id and s.who = 'chief' and s.step >= 3 and not ('k3_hat_oldstraw' = any(coalesce(p.owned, '{}')));

select '村長的老草帽設定完成 👒' as result;
