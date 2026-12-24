-- repeat, shuffle, mute and unticked items, so the shared link can start the same way
alter table public.play_orders add column if not exists settings jsonb not null default '{}';
