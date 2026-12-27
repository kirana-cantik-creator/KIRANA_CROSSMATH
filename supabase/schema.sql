-- KIRANA CROSSMATH: jalankan di Supabase > SQL Editor
create table if not exists public.scores (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  xp integer not null default 0 check (xp >= 0),
  wins integer not null default 0 check (wins >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.saves (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null check (pg_column_size(data) < 200000),
  updated_at timestamptz not null default now()
);
alter table public.scores enable row level security;
alter table public.saves enable row level security;
create policy "skor dibaca semua" on public.scores for select using (true);
create policy "tambah skor sendiri" on public.scores for insert to authenticated with check (auth.uid() = user_id);
create policy "ubah skor sendiri" on public.scores for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "data sendiri" on public.saves for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select on public.scores to anon, authenticated;
grant insert, update on public.scores to authenticated;
grant select, insert, update, delete on public.saves to authenticated;
