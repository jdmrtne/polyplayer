create table public.media_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  file_name text not null check (char_length(file_name) between 1 and 255),
  storage_path text not null unique,
  media_type text not null check (media_type in ('photo','video')),
  mime_type text not null check (mime_type in ('image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm')),
  file_size bigint not null check (file_size between 1 and 52428800),
  created_at timestamptz not null default now(),
  check (storage_path like user_id::text || '/%')
);
alter table public.media_files enable row level security;
revoke all on public.media_files from anon, authenticated;
grant select, insert, delete on public.media_files to authenticated;
create policy "own select" on public.media_files for select to authenticated using (user_id = auth.uid());
create policy "own insert" on public.media_files for insert to authenticated with check (user_id = auth.uid());
create policy "own delete" on public.media_files for delete to authenticated using (user_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('polyplayer-media','polyplayer-media',false,52428800,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm']);
create policy "polyplayer read" on storage.objects for select to authenticated
  using (bucket_id = 'polyplayer-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "polyplayer upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'polyplayer-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "polyplayer delete" on storage.objects for delete to authenticated
  using (bucket_id = 'polyplayer-media' and (storage.foldername(name))[1] = auth.uid()::text);
