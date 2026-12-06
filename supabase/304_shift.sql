-- 304 接班記帳本：登入後把整本記錄存一份在雲端（一個帳號一筆）
-- 可以重複貼上執行，不會刪資料。

create table if not exists public.shift_books (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint shift_books_size check (octet_length(data::text) < 600000)
);
alter table public.shift_books enable row level security;

-- 只有自己看得到、改得到自己的那一筆
drop policy if exists shift_books_sel on public.shift_books;
create policy shift_books_sel on public.shift_books for select to authenticated using (user_id = auth.uid());
drop policy if exists shift_books_ins on public.shift_books;
create policy shift_books_ins on public.shift_books for insert to authenticated with check (user_id = auth.uid());
drop policy if exists shift_books_upd on public.shift_books;
create policy shift_books_upd on public.shift_books for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists shift_books_del on public.shift_books;
create policy shift_books_del on public.shift_books for delete to authenticated using (user_id = auth.uid());

revoke all on public.shift_books from anon;
grant select, insert, update, delete on public.shift_books to authenticated;
