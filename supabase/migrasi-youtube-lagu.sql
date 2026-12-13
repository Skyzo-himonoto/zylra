-- Video YouTube yang dipilih admin secara manual (bukan pencocokan otomatis dari Spotify)
create table if not exists public.youtube_lagu (
  id uuid primary key default gen_random_uuid(),
  video_id text not null unique,
  judul text not null,
  artis text not null default '',
  cover text,
  youtube_url text not null,
  dibuat timestamptz not null default now()
);

alter table public.youtube_lagu enable row level security;

drop policy if exists "baca youtube_lagu" on public.youtube_lagu;
create policy "baca youtube_lagu" on public.youtube_lagu
  for select to authenticated using (true);

drop policy if exists "admin tambah youtube_lagu" on public.youtube_lagu;
create policy "admin tambah youtube_lagu" on public.youtube_lagu
  for insert to authenticated with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','sekretaris'))
  );

drop policy if exists "admin hapus youtube_lagu" on public.youtube_lagu;
create policy "admin hapus youtube_lagu" on public.youtube_lagu
  for delete to authenticated using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','sekretaris'))
  );

grant select, insert, delete on public.youtube_lagu to authenticated;

-- Durasi untuk daftar import Spotify (metadata tampilan)
alter table public.spotify_lagu add column if not exists durasi_ms integer;
