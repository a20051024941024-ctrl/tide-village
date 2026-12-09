-- 305 每週新深海生物：棺材魚（Chaunax endeavouri，furry coffinfish）：可以重複執行
-- 排在黑淵裂縫 deep_queue 的 ord 16（2027-02-26 星期五解鎖），白化／螢光棺材魚、藍色海蟾魚（近親 Chaunacops coloratus）同一週。
insert into public.fish_species (id, name, rarity, min_w, max_w) values
  ('coffinfish', '棺材魚', '稀有', 0.1, 0.6),
  ('coffinfish_albino', '白化棺材魚', '稀有', 0.1, 0.6),
  ('coffinfish_glow', '螢光棺材魚', '稀有', 0.1, 0.6),
  ('coffinfish_blue', '藍色海蟾魚', '稀有', 0.05, 0.3)
on conflict (id) do nothing;

insert into public.deep_queue (id, ord, min_depth, wt) values
  ('coffinfish', 16, 300, 1.4),
  ('coffinfish_albino', 16, 300, 0.042),
  ('coffinfish_glow', 16, 300, 0.028),
  ('coffinfish_blue', 16, 2000, 0.07)
on conflict (id) do update set ord = excluded.ord, min_depth = excluded.min_depth, wt = excluded.wt;
