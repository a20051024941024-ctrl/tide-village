-- 311 每週新深海生物：深海狗母魚（Bathysaurus ferox，deepsea lizardfish）：可以重複執行
-- 排在黑淵裂縫 deep_queue 的 ord 18（2027-03-12 星期五解鎖），白化／螢光深海狗母魚、真實近親高鰭深海狗母魚（Bathysaurus mollis）同一週。
insert into public.fish_species (id, name, rarity, min_w, max_w) values
  ('lizardfish', '深海狗母魚', '稀有', 0.3, 2.5),
  ('lizardfish_albino', '白化深海狗母魚', '稀有', 0.3, 2.5),
  ('lizardfish_glow', '螢光深海狗母魚', '稀有', 0.3, 2.5),
  ('lizardfish_high', '高鰭深海狗母魚', '稀有', 0.3, 2.5)
on conflict (id) do nothing;

insert into public.deep_queue (id, ord, min_depth, wt) values
  ('lizardfish', 18, 600, 1.0),
  ('lizardfish_albino', 18, 600, 0.03),
  ('lizardfish_glow', 18, 600, 0.02),
  ('lizardfish_high', 18, 1500, 0.05)
on conflict (id) do update set ord = excluded.ord, min_depth = excluded.min_depth, wt = excluded.wt;
