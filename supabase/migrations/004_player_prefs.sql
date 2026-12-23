-- player settings follow the account instead of the browser
create table public.player_prefs (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  media_id uuid not null references public.media_files(id) on delete cascade,
  prefs jsonb not null,
  primary key (user_id, media_id)
);
alter table public.player_prefs enable row level security;
revoke all on public.player_prefs from anon, authenticated;
grant select, insert, update on public.player_prefs to authenticated;
create policy "own prefs" on public.player_prefs to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
