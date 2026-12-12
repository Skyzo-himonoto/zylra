-- Tabel daftar tampilan lagu dari playlist Spotify (metadata saja, tidak diputar di Zylra)
create table if not exists public.spotify_lagu (
  id uuid primary key default gen_random_uuid(),
  spotify_track_id text not null unique,
  judul text not null,
  artis text not null default '',
  cover text,
  spotify_url text not null,
  playlist_id text,
  dibuat timestamptz not null default now()
);

alter table public.spotify_lagu enable row level security;

-- Semua user yang sudah login boleh baca; penulisan hanya lewat server (service role)
drop policy if exists "baca spotify_lagu" on public.spotify_lagu;
create policy "baca spotify_lagu" on public.spotify_lagu
  for select to authenticated using (true);

grant select on public.spotify_lagu to authenticated;
