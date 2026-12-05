-- ===== Live chat: ruang publik + ruang privat dengan kode =====
-- Jalankan di Supabase → SQL Editor sekali. Aman dijalankan ulang.

create table if not exists public.chat_room (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(nama) between 1 and 60),
  tipe text not null default 'publik' check (tipe in ('publik','privat')),
  kode text unique,
  dibuat_oleh uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.chat_anggota (
  room_id uuid not null references public.chat_room(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table if not exists public.chat_pesan (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_room(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  nama text not null,
  kind text not null default 'teks' check (kind in ('teks','stiker')),
  isi text not null check (char_length(isi) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists chat_pesan_room_idx on public.chat_pesan (room_id, created_at);

create table if not exists public.chat_laporan (
  id uuid primary key default gen_random_uuid(),
  pesan_id uuid not null references public.chat_pesan(id) on delete cascade,
  pelapor_id uuid not null references public.profiles(id) on delete cascade,
  alasan text not null default '',
  created_at timestamptz not null default now()
);

-- Ruang publik awal
insert into public.chat_room (nama, tipe) select 'Diskusi Umum', 'publik'
where not exists (select 1 from public.chat_room where tipe = 'publik');

-- Fungsi bantu: apakah user anggota ruang ini (ruang publik dianggap terbuka untuk semua yang login)
create or replace function public.boleh_lihat_room(rid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.chat_room r where r.id = rid and r.tipe = 'publik')
      or exists (select 1 from public.chat_anggota a where a.room_id = rid and a.user_id = auth.uid())
      or public.is_admin()
$$;

alter table public.chat_room enable row level security;
alter table public.chat_anggota enable row level security;
alter table public.chat_pesan enable row level security;
alter table public.chat_laporan enable row level security;

-- Ruang: terlihat jika publik, anggota, atau admin. Kode hanya lewat API (kolom kode tidak diberikan ke klien).
drop policy if exists "room_lihat" on public.chat_room;
create policy "room_lihat" on public.chat_room for select using (public.boleh_lihat_room(id));
drop policy if exists "room_admin" on public.chat_room;
create policy "room_admin" on public.chat_room for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anggota_lihat" on public.chat_anggota;
create policy "anggota_lihat" on public.chat_anggota for select using (user_id = auth.uid() or public.is_admin());

-- Pesan: hanya dibaca anggota ruang. Penulisan HANYA lewat API (agar filter kata berjalan).
drop policy if exists "pesan_lihat" on public.chat_pesan;
create policy "pesan_lihat" on public.chat_pesan for select using (public.boleh_lihat_room(room_id));
drop policy if exists "pesan_hapus_admin" on public.chat_pesan;
create policy "pesan_hapus_admin" on public.chat_pesan for delete using (public.is_admin());

-- Laporan: pelapor menulis lewat API; admin melihat semua
drop policy if exists "laporan_admin" on public.chat_laporan;
create policy "laporan_admin" on public.chat_laporan for select using (public.is_admin());

grant select on public.chat_room, public.chat_anggota, public.chat_pesan, public.chat_laporan to authenticated;
grant delete on public.chat_pesan to authenticated;
grant all on public.chat_room, public.chat_anggota, public.chat_pesan, public.chat_laporan to service_role;

-- Aktifkan realtime untuk pesan baru
do $$ begin
  alter publication supabase_realtime add table public.chat_pesan;
exception when duplicate_object then null;
end $$;
