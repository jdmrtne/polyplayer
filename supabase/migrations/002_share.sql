create table public.shares (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  prefs jsonb not null default '{}'
);
alter table public.shares enable row level security;
revoke all on public.shares from anon, authenticated;
grant select, insert, update, delete on public.shares to authenticated;
grant select on public.shares to service_role;
grant select on public.media_files to service_role;
create policy "own share" on public.shares to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
