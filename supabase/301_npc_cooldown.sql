-- 301 村民吵架不要一直吵（可以重複執行）
-- 作者 12/3 看村報：「聽說老港在食堂跟阿木吵了一架；阿木在食堂跟老港吵了一架。」→「他們是要吵多久」
-- 1) 同一對村民吵完，三天內見面不會再吵，會慢慢和好；從不合回到正常時記一筆「和好了」
-- 2) 村報的八卦同一對只寫一次，而且先寫和好、變朋友這種好消息

create or replace function public._npc_meet(x text, y text, p_place text, p_at timestamptz) returns void language plpgsql security definer set search_path = public as $$
declare cool boolean; sc0 numeric; r public.npc_rel; nx public.npcs; ny public.npcs; d numeric; before text; after text; pl text; nmx text; nmy text;
begin
  select * into r from public.npc_rel where a = least(x, y) and b = greatest(x, y) for update;
  if r.a is null then insert into public.npc_rel (a, b) values (least(x, y), greatest(x, y)) returning * into r; end if;
  if r.last_at is not null and r.last_at > p_at - interval '20 minutes' then return; end if;   -- 剛剛才聊過
  select * into nx from public.npcs where id = x; select * into ny from public.npcs where id = y;
  select name into pl from public.npc_places where id = p_place;
  nmx := split_part(nx.name, ' ', array_length(string_to_array(nx.name, ' '), 1)); nmy := split_part(ny.name, ' ', array_length(string_to_array(ny.name, ' '), 1));
  -- 合不合得來：兩個人都愛聊天比較容易變熟；競爭對手容易鬥嘴
  -- 越熟越難再加（最好的朋友要很久才當得上）；個性差很多的人比較容易吵
  d := (0.6 + ((nx.traits->>'social')::numeric + (ny.traits->>'social')::numeric) * 0.8 + (random() - 0.3) * 4.5 - abs((nx.traits->>'diligent')::numeric - (ny.traits->>'diligent')::numeric) * 1.5);
  if d > 0 then d := d * (1 - greatest(0, r.score) / 115); end if;
  if r.base = 'rival' then d := d - 1.5 + (random() - 0.5) * 4; end if;
  if r.score < -30 then d := d - 2; end if;
  -- 301：作者「他們是要吵多久」→ 吵完三天內不會再吵（各自冷靜，見面反而慢慢和好）
  cool := exists (select 1 from public.npc_mem m where m.npc = x and m.about = y and m.kind in ('quarrel', 'fallout') and m.at > p_at - interval '3 days');
  if cool and d < 0 then d := random() * 0.8; end if;
  sc0 := r.score;
  before := public._rel_label(r.base, r.score);
  update public.npc_rel set score = least(100, greatest(-100, score + d)), meets = meets + 1, last_at = p_at where a = r.a and b = r.b returning * into r;
  after := public._rel_label(r.base, r.score);
  if d < -2 then
    perform public._remember(x, p_at, 'quarrel', y, 3, '在' || pl || '跟' || nmy || '吵了一架');
    perform public._remember(y, p_at, 'quarrel', x, 3, '在' || pl || '跟' || nmx || '吵了一架');
  else
    perform public._remember(x, p_at, 'chat', y, 1, '在' || pl || '跟' || nmy || '聊天');
    perform public._remember(y, p_at, 'chat', x, 1, '在' || pl || '跟' || nmx || '聊天');
  end if;
  if sc0 < 0 and r.score >= 0 then   -- 301：從不合拉回來 → 和好了，村報會寫
    perform public._remember(x, p_at, 'makeup', y, 4, '跟' || nmy || '和好了');
    perform public._remember(y, p_at, 'makeup', x, 4, '跟' || nmx || '和好了');
  end if;
  if after <> before and after in ('朋友', '同事・朋友', '好友') then
    perform public._remember(x, p_at, case when after = '好友' then 'bestie' else 'friend' end, y, case when after = '好友' then 5 else 4 end, '跟' || nmy || '變成' || after || '了');
    perform public._remember(y, p_at, case when after = '好友' then 'bestie' else 'friend' end, x, case when after = '好友' then 5 else 4 end, '跟' || nmx || '變成' || after || '了');
  elsif after <> before and after = '不合' then
    perform public._remember(x, p_at, 'fallout', y, 4, '跟' || nmy || '鬧翻了');
    perform public._remember(y, p_at, 'fallout', x, 4, '跟' || nmx || '鬧翻了');
  end if;
end $$;
revoke all on function public._npc_meet(text, text, text, timestamptz) from public, anon, authenticated;

create or replace function public._news_make(p_day date) returns public.news language plpgsql security definer set search_path = public as $$
declare y date := p_day - 1; items jsonb := '[]'::jsonb; feat uuid[] := '{}'; r record; t text; nm text; cnt int; tot int; w jsonb; ms bigint; wx text := ''; paper public.news;
  wxname jsonb := '{"sunny":"晴天","cloudy":"多雲","rain":"下雨","fog":"起霧","storm":"暴風雨"}';
begin
  select * into paper from public.news where day = p_day; if paper.day is not null then return paper; end if;
  -- 頭條：昨天最厲害的一條（傳說 > 史詩 > 稀有，同等級比重量）
  select c.*, s.name fname into r from public.news_catch c join public.fish_species s on s.id = c.fish where c.day = y
    order by case c.rarity when '傳說' then 0 when '史詩' then 1 when '稀有' then 2 else 3 end, c.w desc limit 1;
  if r.id is not null then
    items := items || jsonb_build_object('k', 'head', 'title', '📰 頭條', 'text', r.nick || ' 昨天釣到了' || r.rarity || '的「' || r.fname || '」' || round(r.w, 2) || ' 公斤！全村都在討論', 'names', jsonb_build_array(r.nick));
    feat := array_append(feat, r.uid);
  else
    items := items || jsonb_build_object('k', 'head', 'title', '📰 頭條', 'text', '昨天的海很平靜，沒有人釣到稀有的魚。今天會是誰呢？', 'names', '[]'::jsonb);
  end if;
  -- 昨天釣最多的人
  select * into r from public.news_daily where day = y order by n desc, uid limit 1;
  if r.uid is not null and r.n >= 5 then
    items := items || jsonb_build_object('k', 'king', 'title', '🎣 昨天的釣魚王', 'text', r.nick || ' 一天就釣了 ' || r.n || ' 條魚，手都不會痠嗎？', 'names', jsonb_build_array(r.nick));
    feat := array_append(feat, r.uid);
  end if;
  -- 其他稀有漁獲（最多 4 條，不重複人）
  t := ''; cnt := 0;
  for r in select distinct on (c.uid) c.*, s.name fname from public.news_catch c join public.fish_species s on s.id = c.fish where c.day = y and c.rarity <> '常見'
           order by c.uid, case c.rarity when '傳說' then 0 when '史詩' then 1 else 2 end, c.w desc loop
    exit when cnt >= 5;
    if not (r.uid = any(feat)) then t := t || case when cnt > 0 then '、' else '' end || r.nick || '（' || r.fname || ' ' || round(r.w, 2) || 'kg）'; feat := array_append(feat, r.uid); nm := coalesce(nm, '') || r.nick || '|'; cnt := cnt + 1; end if;
  end loop;
  if cnt > 0 then items := items || jsonb_build_object('k', 'rare', 'title', '💎 稀有漁獲', 'text', '昨天還有這些人釣到稀有的魚：' || t, 'names', to_jsonb(string_to_array(rtrim(nm, '|'), '|'))); end if;
  -- 全村一共釣了幾條
  select coalesce(sum(n), 0), count(*) into tot, cnt from public.news_daily where day = y;
  if tot > 0 then items := items || jsonb_build_object('k', 'total', 'title', '📊 村子的數字', 'text', '昨天有 ' || cnt || ' 位釣客，一共釣了 ' || tot || ' 條魚。', 'names', '[]'::jsonb); end if;
  -- 阿福昨天收最多的魚
  select l.*, s.name fname into r from public.fu_log l join public.fish_species s on s.id = l.fish where l.day = y order by l.n desc limit 1;
  if r.fish is not null then items := items || jsonb_build_object('k', 'fu', 'title', '🐟 阿福海產店', 'text', '阿福說昨天收最多的是「' || r.fname || '」，一共 ' || r.n || ' 條。今天的收購單早上 6 點就貼出來了。', 'names', '[]'::jsonb); end if;
  -- 村民的八卦（昨天村民記得的重要的事）
  t := '';
  -- 301：同一對村民只寫一次（以前「老港跟阿木吵架；阿木跟老港吵架」會寫兩次），而且優先寫和好、變朋友這種好消息
  for r in select q.npc, q.txt, q.name from (
             select distinct on (least(m.npc, coalesce(m.about, m.npc)), greatest(m.npc, coalesce(m.about, m.npc))) m.npc, m.txt, n.name, m.imp, m.kind
               from public.npc_mem m join public.npcs n on n.id = m.npc
              where public._tw_day(m.at) = y and m.imp >= 3 and m.kind in ('friend', 'bestie', 'quarrel', 'fallout', 'makeup')
              order by least(m.npc, coalesce(m.about, m.npc)), greatest(m.npc, coalesce(m.about, m.npc)), m.imp desc, m.at desc) q
           order by case when q.kind in ('makeup', 'bestie', 'friend') then 0 else 1 end, q.imp desc, random() limit 3 loop
    t := t || case when t <> '' then '；' else '' end || split_part(r.name, ' ', array_length(string_to_array(r.name, ' '), 1)) || r.txt;
  end loop;
  if t <> '' then items := items || jsonb_build_object('k', 'gossip', 'title', '🗣️ 村民八卦', 'text', '聽說' || t || '。', 'names', '[]'::jsonb); end if;
  -- 新作品
  select count(*) into cnt from public.designs where owner = public._ling_id() and public._tw_day(created_at) = y;
  select count(*) into tot from public.furn_designs where public._tw_day(created_at) = y;
  if cnt + tot > 0 then items := items || jsonb_build_object('k', 'new', 'title', '🆕 商店街新貨', 'text', '阿綾昨天設計了 ' || cnt || ' 件新衣服，阿木做了 ' || tot || ' 件新家具，都在商店街。', 'names', '[]'::jsonb); end if;
  -- 老港這週的手作
  select g.*, d.name dname into r from public.gang_weekly g join public.designs d on d.id = g.design_id where g.week = public._gang_week();
  if r.week is not null then items := items || jsonb_build_object('k', 'gang', 'title', '⚓ 老港的手作', 'text', '這週的「' || r.dname || '」' || case when r.sold >= r.stock then '已經賣完了。' else '還剩 ' || (r.stock - r.sold) || ' 件，去港口碼頭找老港。' end, 'names', '[]'::jsonb); end if;
  -- 090：海洋事件也上報 —— 昨天的全服大魚結果
  for r in select b.kind, b.state, (select l.name from public.boss_pull_log l where l.boss_id = b.id order by l.power desc limit 1) as top, (select count(*) from public.boss_pull_log l where l.boss_id = b.id) as n
           from public.world_boss b where public._tw_day(b.start_at) = y and b.state in ('won', 'lost') order by b.start_at loop
    nm := case r.kind when 'dragon' then '海龍王' when 'gwhite' then '巨大白鯊' when 'oarking' then '皇帶魚王' else '大魚' end;
    items := items || jsonb_build_object('k', 'boss', 'title', '🐋 全服合作大魚', 'text', case when r.state = 'won' then '昨天 ' || r.n || ' 位釣客一起把「' || nm || '」拉上來了！出力最多的是 ' || coalesce(r.top, '一位釣客') || '。'
      else '昨天的「' || nm || '」太強了，' || r.n || ' 位釣客一起拉還是讓牠跑掉了，下次再挑戰！' end, 'names', case when r.top is not null and r.state = 'won' then jsonb_build_array(r.top) else '[]'::jsonb end);
  end loop;
  -- 090：昨天博物館第一次收到的魚（首位捐贈者）
  t := ''; cnt := 0;
  for r in select m.first_name, coalesce(sp.name, m.slot) as fname from public.museum m left join public.fish_species sp on sp.id = m.slot where public._tw_day(m.first_at) = y order by m.first_at limit 5 loop
    t := t || case when cnt > 0 then '、' else '' end || coalesce(r.first_name, '一位釣客') || '（' || r.fname || '）'; cnt := cnt + 1; end loop;
  if cnt > 0 then items := items || jsonb_build_object('k', 'museum', 'title', '🏛️ 博物館新展品', 'text', '海洋博物館昨天第一次收到這些魚：' || t || '，快去看看！', 'names', '[]'::jsonb); end if;
  -- 090：今天開始（或正在進行）的節慶
  for r in select fe.name, fe.kind, fe.ends_at from public.festivals fe where p_day between public._tw_day(fe.starts_at) and public._tw_day(fe.ends_at) order by fe.starts_at limit 2 loop
    items := items || jsonb_build_object('k', 'fest', 'title', '🏮 節慶活動', 'text', '「' || r.name || '」進行中，到 ' || to_char(r.ends_at at time zone 'Asia/Taipei', 'MM/DD HH24:MI') || '。點頭像的「🏮 節慶」看有什麼限定活動。', 'names', '[]'::jsonb);
  end loop;
  -- 今天的天氣（跟遊戲裡同一套）
  foreach cnt in array array[9, 13, 18, 21] loop
    ms := (extract(epoch from (p_day::timestamp + make_interval(hours => cnt)) at time zone 'Asia/Taipei') * 1000)::bigint;
    wx := wx || case when wx <> '' then '、' else '' end || cnt || ' 點' || coalesce(wxname->>(public._weather(ms)->>'k'), '晴天');
  end loop;
  items := items || jsonb_build_object('k', 'wx', 'title', '🌤️ 今天的天氣', 'text', wx || '。', 'names', '[]'::jsonb);
  insert into public.news (day, body, featured) values (p_day, jsonb_build_object('items', items), feat) on conflict (day) do nothing returning * into paper;
  if paper.day is null then select * into paper from public.news where day = p_day; end if;
  -- 上報的人：推播通知（可以在設定關掉「上報」）
  for cnt in 1 .. coalesce(array_length(feat, 1), 0) loop
    perform public._push(feat[cnt], 'news', '📰 你上報了！', '今天的《潮汐村報》有寫到你，去廣場找阿報看看');
  end loop;
  delete from public.news where day < p_day - 6;
  delete from public.news_catch where day < p_day - 8;
  delete from public.news_daily where day < p_day - 8;
  return paper;
end $$;
revoke all on function public._news_make(date) from public, anon, authenticated;
select '村民吵架冷靜期、村報八卦不重複 設定完成 🗣️' as result;
