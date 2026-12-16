-- 308 每週新深海生物：大鰭魷魚（Magnapinna，bigfin squid）：可以重複執行
-- 排在黑淵裂縫 deep_queue 的 ord 17（2027-03-05 星期五解鎖），白化／螢光大鰭魷魚同一週。
insert into public.fish_species (id, name, rarity, min_w, max_w) values
  ('bigfin', '大鰭魷魚', '稀有', 0.5, 5),
  ('bigfin_albino', '白化大鰭魷魚', '稀有', 0.5, 5),
  ('bigfin_glow', '螢光大鰭魷魚', '稀有', 0.5, 5)
on conflict (id) do nothing;

insert into public.deep_queue (id, ord, min_depth, wt) values
  ('bigfin', 17, 1900, 1.0),
  ('bigfin_albino', 17, 1900, 0.03),
  ('bigfin_glow', 17, 1900, 0.02)
on conflict (id) do update set ord = excluded.ord, min_depth = excluded.min_depth, wt = excluded.wt;
