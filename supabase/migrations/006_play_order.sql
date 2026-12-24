-- the owner's video order, also the starting order on the shared link
create table public.play_orders (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  ids jsonb not null default '[]'
);
alter table public.play_orders enable row level security;
revoke all on public.play_orders from anon, authenticated;
grant select, insert, update on public.play_orders to authenticated;
grant select on public.play_orders to service_role;
create policy "own order" on public.play_orders to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
