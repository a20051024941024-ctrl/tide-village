-- 300 排班小幫手：團隊、成員、缺人需求、排班、不能上的時間、換班
-- 可以重複貼上執行，不會刪資料。

create table if not exists public.pb_teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30),
  code text not null unique,
  owner uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.pb_teams add column if not exists dl_dow int not null default 4 check (dl_dow between 0 and 6);   -- 每週幾截止回報下週不能上的時間（0＝週日）
alter table public.pb_teams add column if not exists dl_time time not null default '23:00';
create table if not exists public.pb_members (
  team_id uuid not null references public.pb_teams (id) on delete cascade,
  user_id uuid not null,
  name text not null check (char_length(name) between 1 and 20),
  role text not null default 'staff' check (role in ('admin', 'manager', 'staff')),
  wage int not null default 0 check (wage between 0 and 100000),
  works boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
alter table public.pb_members add column if not exists no text not null default '' check (char_length(no) <= 10);   -- 員工編號，例如 C01
create table if not exists public.pb_needs (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.pb_teams (id) on delete cascade,
  day date not null,
  t1 time not null,
  t2 time not null,
  cnt int not null default 1 check (cnt between 1 and 50),
  note text not null default '' check (char_length(note) <= 60),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists pb_needs_day on public.pb_needs (team_id, day);
alter table public.pb_needs alter column t2 drop not null;   -- 下班時間可以不寫（只寫幾點開始）
create table if not exists public.pb_assigns (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.pb_needs (id) on delete cascade,
  team_id uuid not null references public.pb_teams (id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  unique (need_id, user_id)
);
create table if not exists public.pb_offs (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.pb_teams (id) on delete cascade,
  user_id uuid not null default auth.uid(),
  day date not null,
  t1 time,           -- 空的＝整天不能
  t2 time,
  note text not null default '' check (char_length(note) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists pb_offs_day on public.pb_offs (team_id, day);
create table if not exists public.pb_swaps (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.pb_teams (id) on delete cascade,
  assign_id uuid not null references public.pb_assigns (id) on delete cascade,
  from_user uuid not null default auth.uid(),
  to_user uuid,
  note text not null default '' check (char_length(note) <= 60),
  status text not null default 'open' check (status in ('open', 'taken', 'done', 'no', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.pb_teams enable row level security;
alter table public.pb_members enable row level security;
alter table public.pb_needs enable row level security;
alter table public.pb_assigns enable row level security;
alter table public.pb_offs enable row level security;
alter table public.pb_swaps enable row level security;

-- 我在這個團隊是什麼角色（不是成員就是空的）
create or replace function public.pb_role(p_team uuid) returns text language sql stable security definer set search_path = public as $$
  select role from public.pb_members where team_id = p_team and user_id = auth.uid();
$$;

drop policy if exists pb_teams_sel on public.pb_teams;
create policy pb_teams_sel on public.pb_teams for select using (public.pb_role(id) is not null);
drop policy if exists pb_members_sel on public.pb_members;
create policy pb_members_sel on public.pb_members for select using (public.pb_role(team_id) is not null);

-- 缺人需求：大家看得到；排班的人、經理可以新增修改刪除
drop policy if exists pb_needs_sel on public.pb_needs;
create policy pb_needs_sel on public.pb_needs for select using (public.pb_role(team_id) is not null);
drop policy if exists pb_needs_ins on public.pb_needs;
create policy pb_needs_ins on public.pb_needs for insert with check (public.pb_role(team_id) in ('admin', 'manager'));
drop policy if exists pb_needs_upd on public.pb_needs;
create policy pb_needs_upd on public.pb_needs for update using (public.pb_role(team_id) in ('admin', 'manager')) with check (public.pb_role(team_id) in ('admin', 'manager'));
drop policy if exists pb_needs_del on public.pb_needs;
create policy pb_needs_del on public.pb_needs for delete using (public.pb_role(team_id) in ('admin', 'manager'));

-- 排班：大家看得到；只有排班的人可以排
drop policy if exists pb_assigns_sel on public.pb_assigns;
create policy pb_assigns_sel on public.pb_assigns for select using (public.pb_role(team_id) is not null);
drop policy if exists pb_assigns_ins on public.pb_assigns;
create policy pb_assigns_ins on public.pb_assigns for insert with check (public.pb_role(team_id) = 'admin'
  and exists (select 1 from public.pb_needs n where n.id = need_id and n.team_id = pb_assigns.team_id)
  and exists (select 1 from public.pb_members m where m.team_id = pb_assigns.team_id and m.user_id = pb_assigns.user_id));
drop policy if exists pb_assigns_del on public.pb_assigns;
create policy pb_assigns_del on public.pb_assigns for delete using (public.pb_role(team_id) = 'admin');

-- 不能上的時間：大家看得到（排班要看）；只能填自己的
drop policy if exists pb_offs_sel on public.pb_offs;
create policy pb_offs_sel on public.pb_offs for select using (public.pb_role(team_id) is not null);
drop policy if exists pb_offs_ins on public.pb_offs;
create policy pb_offs_ins on public.pb_offs for insert with check (user_id = auth.uid() and public.pb_role(team_id) is not null);
drop policy if exists pb_offs_del on public.pb_offs;
create policy pb_offs_del on public.pb_offs for delete using (user_id = auth.uid());

-- 換班：大家看得到；自己的班才能丟出來；接、同意都走下面的函式
drop policy if exists pb_swaps_sel on public.pb_swaps;
create policy pb_swaps_sel on public.pb_swaps for select using (public.pb_role(team_id) is not null);
drop policy if exists pb_swaps_ins on public.pb_swaps;
create policy pb_swaps_ins on public.pb_swaps for insert with check (from_user = auth.uid() and status = 'open' and to_user is null
  and exists (select 1 from public.pb_assigns a where a.id = assign_id and a.user_id = auth.uid() and a.team_id = pb_swaps.team_id));

grant select on public.pb_teams, public.pb_members, public.pb_needs, public.pb_assigns, public.pb_offs, public.pb_swaps to authenticated;
grant insert, update, delete on public.pb_needs to authenticated;
grant insert, delete on public.pb_assigns, public.pb_offs to authenticated;
grant insert on public.pb_swaps to authenticated;

-- 開一個新團隊（自己是排班的人）
create or replace function public.pb_create(p_name text, p_me text) returns public.pb_teams
language plpgsql security definer set search_path = public as $$
declare t public.pb_teams; c text; i int := 0;
begin
  if auth.uid() is null then raise exception '還沒登入'; end if;
  if (select count(*) from public.pb_members where user_id = auth.uid() and role = 'admin') >= 10 then raise exception '一個人最多開 10 個團隊'; end if;
  loop
    c := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from public.pb_teams where code = c);
    i := i + 1; if i > 20 then raise exception '請再試一次'; end if;
  end loop;
  insert into public.pb_teams (name, code, owner) values (btrim(p_name), c, auth.uid()) returning * into t;
  insert into public.pb_members (team_id, user_id, name, role) values (t.id, auth.uid(), btrim(p_me), 'admin');
  return t;
end $$;

-- 用加入碼加入團隊（一開始是員工）；可以順便填團編（例如 C16）
drop function if exists public.pb_join(text, text);
create or replace function public.pb_join(p_code text, p_me text, p_no text default '') returns public.pb_teams
language plpgsql security definer set search_path = public as $$
declare t public.pb_teams;
begin
  if auth.uid() is null then raise exception '還沒登入'; end if;
  select * into t from public.pb_teams where code = upper(btrim(p_code));
  if t.id is null then raise exception '找不到這個加入碼'; end if;
  if (select count(*) from public.pb_members where team_id = t.id) >= 80 then raise exception '這個團隊人數滿了'; end if;
  insert into public.pb_members (team_id, user_id, name, no) values (t.id, auth.uid(), btrim(p_me), upper(left(btrim(coalesce(p_no, '')), 10)))
    on conflict (team_id, user_id) do update set name = excluded.name, no = case when excluded.no <> '' then excluded.no else pb_members.no end;
  return t;
end $$;

-- 排班的人改成員：角色、時薪、要不要排班、員工編號
drop function if exists public.pb_set_member(uuid, uuid, text, int, boolean);
create or replace function public.pb_set_member(p_team uuid, p_user uuid, p_role text, p_wage int, p_works boolean, p_no text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.pb_role(p_team) is distinct from 'admin' then raise exception '只有排班的人可以改'; end if;
  if p_user = auth.uid() and p_role <> 'admin' and (select count(*) from public.pb_members where team_id = p_team and role = 'admin') <= 1 then raise exception '至少要留一個排班的人'; end if;
  update public.pb_members set role = p_role, wage = greatest(0, least(100000, p_wage)), works = p_works, no = upper(left(btrim(coalesce(p_no, '')), 10)) where team_id = p_team and user_id = p_user;
end $$;

-- 排班的人改團隊：名字、每週回報截止時間
create or replace function public.pb_set_team(p_team uuid, p_name text, p_dow int, p_time time) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.pb_role(p_team) is distinct from 'admin' then raise exception '只有排班的人可以改'; end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 30 then raise exception '名字要 1～30 個字'; end if;
  update public.pb_teams set name = btrim(p_name), dl_dow = greatest(0, least(6, p_dow)), dl_time = p_time where id = p_team;
end $$;

-- 移除成員（排班的人），或自己退出
create or replace function public.pb_remove(p_team uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_user <> auth.uid() and public.pb_role(p_team) is distinct from 'admin' then raise exception '只有排班的人可以移除別人'; end if;
  if (select role from public.pb_members where team_id = p_team and user_id = p_user) = 'admin' and (select count(*) from public.pb_members where team_id = p_team and role = 'admin') <= 1 then raise exception '最後一個排班的人不能退出，先把別人設成排班的人'; end if;
  delete from public.pb_assigns a using public.pb_needs n where a.need_id = n.id and a.team_id = p_team and a.user_id = p_user and n.day >= current_date;
  delete from public.pb_offs where team_id = p_team and user_id = p_user;
  delete from public.pb_members where team_id = p_team and user_id = p_user;
end $$;

-- 改自己在團隊裡的名字、團編
drop function if exists public.pb_rename(uuid, text);
create or replace function public.pb_rename(p_team uuid, p_name text, p_no text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 20 then raise exception '名字要 1～20 個字'; end if;
  update public.pb_members set name = btrim(p_name), no = coalesce(upper(left(btrim(p_no), 10)), no) where team_id = p_team and user_id = auth.uid();
end $$;

-- 換班：同事按「我接」
create or replace function public.pb_swap_take(p_swap uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s public.pb_swaps;
begin
  select * into s from public.pb_swaps where id = p_swap for update;
  if s.id is null or s.status <> 'open' then raise exception '這個換班已經有人接了或取消了'; end if;
  if s.from_user = auth.uid() then raise exception '不能接自己的班'; end if;
  if public.pb_role(s.team_id) is null then raise exception '你不是這個團隊的人'; end if;
  update public.pb_swaps set to_user = auth.uid(), status = 'taken' where id = p_swap;
end $$;

-- 換班：排班的人同意（班表自動改）或不同意；丟出來的人也可以取消
create or replace function public.pb_swap_decide(p_swap uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = public as $$
declare s public.pb_swaps; a public.pb_assigns;
begin
  select * into s from public.pb_swaps where id = p_swap for update;
  if s.id is null then raise exception '找不到這個換班'; end if;
  if s.from_user = auth.uid() and not p_ok and s.status in ('open', 'taken') then update public.pb_swaps set status = 'cancelled' where id = p_swap; return; end if;
  if public.pb_role(s.team_id) is distinct from 'admin' then raise exception '只有排班的人可以決定'; end if;
  if s.status <> 'taken' and p_ok then raise exception '還沒有人接這個班'; end if;
  if not p_ok then update public.pb_swaps set status = case when s.status = 'taken' then 'open' else 'no' end, to_user = null where id = p_swap; return; end if;
  select * into a from public.pb_assigns where id = s.assign_id;
  if a.id is null then raise exception '這個班已經被刪掉了'; end if;
  if exists (select 1 from public.pb_assigns where need_id = a.need_id and user_id = s.to_user) then raise exception '接的人已經在這個班裡了'; end if;
  update public.pb_assigns set user_id = s.to_user where id = a.id;
  update public.pb_swaps set status = 'done' where id = p_swap;
end $$;

revoke all on function public.pb_create(text, text), public.pb_join(text, text, text), public.pb_set_member(uuid, uuid, text, int, boolean, text), public.pb_set_team(uuid, text, int, time), public.pb_remove(uuid, uuid), public.pb_rename(uuid, text, text), public.pb_swap_take(uuid), public.pb_swap_decide(uuid, boolean) from public, anon;
grant execute on function public.pb_create(text, text), public.pb_join(text, text, text), public.pb_set_member(uuid, uuid, text, int, boolean, text), public.pb_set_team(uuid, text, int, time), public.pb_remove(uuid, uuid), public.pb_rename(uuid, text, text), public.pb_swap_take(uuid), public.pb_swap_decide(uuid, boolean) to authenticated;

do $$ declare t text; begin
  foreach t in array array['pb_members', 'pb_needs', 'pb_assigns', 'pb_offs', 'pb_swaps'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
exception when undefined_object then null; end $$;

-- 員工自己選班：排班的人丟出缺人的時段，員工按「我要上」（還有位置、還沒過的才可以）
create or replace function public.pb_pick(p_need uuid) returns void
language plpgsql security definer set search_path = public as $$
declare n public.pb_needs;
begin
  select * into n from public.pb_needs where id = p_need for update;
  if n.id is null then raise exception '找不到這個班'; end if;
  if public.pb_role(n.team_id) is null then raise exception '你不是這個團隊的人'; end if;
  if n.day < (now() at time zone 'Asia/Taipei')::date then raise exception '這個班已經過了'; end if;
  if exists (select 1 from public.pb_assigns where need_id = p_need and user_id = auth.uid()) then return; end if;
  if (select count(*) from public.pb_assigns where need_id = p_need) >= n.cnt then raise exception '這個班已經滿了'; end if;
  insert into public.pb_assigns (need_id, team_id, user_id) values (p_need, n.team_id, auth.uid());
end $$;

-- 員工取消自己選的班：只能在那週的回報截止之前；過了要用「換班」
create or replace function public.pb_unpick(p_need uuid) returns void
language plpgsql security definer set search_path = public as $$
declare n public.pb_needs; t public.pb_teams; wk date; dl timestamp;
begin
  select * into n from public.pb_needs where id = p_need;
  if n.id is null then raise exception '找不到這個班'; end if;
  select * into t from public.pb_teams where id = n.team_id;
  wk := n.day - ((extract(isodow from n.day)::int) - 1);
  dl := (wk - 7 + ((t.dl_dow + 6) % 7))::timestamp + t.dl_time;
  if (now() at time zone 'Asia/Taipei') > dl then raise exception '這週已經截止了，不能自己取消，請用「想換班」'; end if;
  delete from public.pb_assigns where need_id = p_need and user_id = auth.uid();
end $$;
revoke all on function public.pb_pick(uuid), public.pb_unpick(uuid) from public, anon;
grant execute on function public.pb_pick(uuid), public.pb_unpick(uuid) to authenticated;
