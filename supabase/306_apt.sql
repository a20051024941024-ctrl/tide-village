-- 306 禁區公寓（apps/apt）：取暱稱就能玩，進度（錢、星星、武器、道具、家）存一份在雲端。
-- 一起打（好友連線）用的是 Realtime 廣播頻道，不用另外開資料表。
-- 可以重複貼上執行，不會刪資料。

create table if not exists public.apt_saves (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nick text not null,
  data jsonb not null,
  stars int not null default 0,
  updated_at timestamptz not null default now(),
  constraint apt_saves_nick check (char_length(nick) between 1 and 12),
  constraint apt_saves_size check (octet_length(data::text) < 100000)
);
alter table public.apt_saves enable row level security;

-- 自己的那一筆：只有自己能改
drop policy if exists apt_saves_ins on public.apt_saves;
create policy apt_saves_ins on public.apt_saves for insert to authenticated with check (user_id = auth.uid());
drop policy if exists apt_saves_upd on public.apt_saves;
create policy apt_saves_upd on public.apt_saves for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists apt_saves_del on public.apt_saves;
create policy apt_saves_del on public.apt_saves for delete to authenticated using (user_id = auth.uid());
-- 自己的整筆看得到；別人的只透過下面的排行榜函式看暱稱和星星
drop policy if exists apt_saves_sel on public.apt_saves;
create policy apt_saves_sel on public.apt_saves for select to authenticated using (user_id = auth.uid());

revoke all on public.apt_saves from anon;
grant select, insert, update, delete on public.apt_saves to authenticated;

-- 星星排行榜（之後做好友、排行榜用）：只回暱稱和星星數
create or replace function public.apt_top(p_limit int default 20)
returns table (nick text, stars int)
language sql stable security definer set search_path = public as $$
  select nick, stars from public.apt_saves order by stars desc, updated_at asc limit least(greatest(p_limit, 1), 50);
$$;
revoke all on function public.apt_top(int) from public, anon;
grant execute on function public.apt_top(int) to authenticated;
