create table public.gifts (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null default '{}'
);
alter table public.gifts enable row level security;
revoke all on public.gifts from anon, authenticated;
grant select, insert, update on public.gifts to authenticated;
grant select on public.gifts to service_role;
create policy "own gift" on public.gifts to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- let the same private bucket hold the song and voice message
update storage.buckets set allowed_mime_types = allowed_mime_types || array['audio/mpeg','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/ogg','audio/webm']
where id = 'polyplayer-media';
