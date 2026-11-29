-- 潮汐釣魚村 v1041：阿默聯名整套多一件「長版風衣」k3_top_coat（作者 Meshy 生的新衣服）（可以重複執行）
-- 已經拿到阿默整套的人也補發。舊的黑影連帽衣照樣留著。

create or replace function public._collab_items(s text, tier integer) returns text[] language sql immutable as $$
  select case tier
    when 1 then array['nfa_c' || s]
    when 2 then array['k3e_' || s]
    when 3 then array['rs_c' || s]
    when 4 then (case s
      when 'wan' then array['k3v_top_tee_cwan', 'k3v_bot_shorts_cwan', 'k3v_shoes_sneak_cwan']
      when 'mo' then array['k3_top_hoodie', 'k3_top_coat', 'k3v_top_coat_cmo', 'k3_hat_cap', 'k3_mask_mask', 'k3v_top_hoodie_cmo', 'k3v_bot_pants_cmo', 'k3v_shoes_sneak_cmo', 'k3v_hat_cap_cmo', 'k3v_mask_mask_cmo']
      when 'ying' then array['k3_top_wave', 'k3_top_loose', 'k3_hat_straw', 'k3v_top_wave_cying', 'k3v_top_loose_cying', 'k3v_bot_pants_cying', 'k3v_shoes_sneak_cying', 'k3v_hat_straw_cying']
      else array[]::text[] end) || array['k3s_' || s]
    else array[]::text[] end $$;

update public.players set owned = owned || array(select v from unnest(array['k3_top_coat', 'k3v_top_coat_cmo']) v where not v = any(owned)) where 'k3s_mo' = any(coalesce(owned, '{}'));

select '阿默長版風衣設定完成 🖤' as result;
