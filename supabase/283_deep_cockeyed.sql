-- 283 每週新深海生物：草莓魷魚（Histioteuthis heteropsis，cock-eyed squid）：可以重複執行
-- 排在黑淵裂縫 deep_queue 的 ord 15（2027-02-19 星期五解鎖），白化／螢光草莓魷魚、傘膜魷魚（近親 Histioteuthis bonnellii）同一週。
insert into public.fish_species (id, name, rarity, min_w, max_w) values
  ('cockeyed', '草莓魷魚', '稀有', 0.05, 0.3),
  ('cockeyed_albino', '白化草莓魷魚', '稀有', 0.05, 0.3),
  ('cockeyed_glow', '螢光草莓魷魚', '稀有', 0.05, 0.3),
  ('cockeyed_web', '傘膜魷魚', '稀有', 0.1, 0.5)
on conflict (id) do nothing;

insert into public.deep_queue (id, ord, min_depth, wt) values
  ('cockeyed', 15, 300, 1.2),
  ('cockeyed_albino', 15, 300, 0.036),
  ('cockeyed_glow', 15, 300, 0.024),
  ('cockeyed_web', 15, 500, 0.06)
on conflict (id) do update set ord = excluded.ord, min_depth = excluded.min_depth, wt = excluded.wt;
