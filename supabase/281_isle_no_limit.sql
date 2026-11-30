-- 281 潮汐釣魚村 v1095：小島沒有地的限制（作者：「小島我覺得就沒有限制」）。可以重複執行。
-- 整座島（不是峭壁、不是海）都算你的地，不用再一格一格開；以前開過的格子照舊。
create or replace function public._isle_tile_mine(tiles integer[], i integer, j integer) returns boolean language sql immutable as $$
  select public._isle_tile_core(i, j) or public._isle_tile_ok(i, j) or public._isle_tile_id(i, j) = any(coalesce(tiles, '{}')) $$;
notify pgrst, 'reload schema';
select '小島整座都可以蓋 🏝️' as result;
