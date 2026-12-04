-- ===== ZYLRA: skema dan aturan akses (Supabase / Postgres) =====
-- Jalankan di Supabase → SQL Editor, sekali. Aman dijalankan ulang untuk bagian "if not exists".

create extension if not exists pgcrypto;

-- Profil pengguna (1:1 dengan auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null default '',
  email text not null default '',
  role text not null default 'anggota' check (role in ('admin','sekretaris','bendahara','anggota')),
  created_at timestamptz not null default now()
);

-- Sesi absen (dibuat admin)
create table if not exists public.sesi (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  tanggal date not null,
  jam_buka time not null,
  jam_telat time not null,
  jam_tutup time not null,
  lat double precision not null,
  lng double precision not null,
  radius int not null default 100 check (radius between 20 and 500),
  dibuat_oleh uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Catatan absen (hanya ditulis server dengan service role)
create table if not exists public.absen (
  id uuid primary key default gen_random_uuid(),
  sesi_id uuid not null references public.sesi(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  nama text not null,
  tanggal date not null,
  jam time not null,
  status text not null check (status in ('Hadir','Telat')),
  metode text not null default 'QR+GPS',
  jarak_m int,
  created_at timestamptz not null default now(),
  unique (sesi_id, user_id)
);

-- Jadwal kegiatan
create table if not exists public.jadwal (
  id uuid primary key default gen_random_uuid(),
  judul text not null check (char_length(judul) <= 80),
  tanggal date not null,
  jam time not null,
  tempat text not null default '',
  dibuat_oleh uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Pengumuman
create table if not exists public.pengumuman (
  id uuid primary key default gen_random_uuid(),
  judul text not null check (char_length(judul) <= 80),
  isi text not null check (char_length(isi) <= 1000),
  oleh_id uuid references public.profiles(id),
  oleh_nama text not null default '',
  created_at timestamptz not null default now()
);

-- ===== Fungsi bantu =====
-- Peran pengguna yang sedang login (SECURITY DEFINER supaya tidak rekursif lewat RLS)
create or replace function public.peran_saya()
returns text
language sql
stable
security definer
set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false) $$;

-- Profil dibuat otomatis saat akun baru dibuat (role selalu anggota)
create or replace function public.buat_profil_baru()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nama, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'nama', ''), coalesce(new.email, ''), 'anggota')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.buat_profil_baru();

-- ===== Row Level Security =====
alter table public.profiles enable row level security;
alter table public.sesi enable row level security;
alter table public.absen enable row level security;
alter table public.jadwal enable row level security;
alter table public.pengumuman enable row level security;

-- profiles: lihat milik sendiri (admin lihat semua); ubah nama sendiri saja; role tidak bisa diubah klien
drop policy if exists "profil_lihat" on public.profiles;
create policy "profil_lihat" on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profil_ubah_nama" on public.profiles;
create policy "profil_ubah_nama" on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = public.peran_saya());

drop policy if exists "profil_admin_ubah_role" on public.profiles;
create policy "profil_admin_ubah_role" on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- sesi: semua yang login bisa lihat; hanya admin yang mengatur
drop policy if exists "sesi_lihat" on public.sesi;
create policy "sesi_lihat" on public.sesi for select using (auth.role() = 'authenticated');
drop policy if exists "sesi_admin" on public.sesi;
create policy "sesi_admin" on public.sesi for all using (public.is_admin()) with check (public.is_admin());

-- absen: hanya lihat catatan sendiri (admin lihat semua). Tidak ada tulis dari klien.
drop policy if exists "absen_lihat" on public.absen;
create policy "absen_lihat" on public.absen for select
  using (auth.uid() = user_id or public.is_admin());

-- jadwal & pengumuman: semua yang login bisa lihat; hanya admin menulis
drop policy if exists "jadwal_lihat" on public.jadwal;
create policy "jadwal_lihat" on public.jadwal for select using (auth.role() = 'authenticated');
drop policy if exists "jadwal_admin" on public.jadwal;
create policy "jadwal_admin" on public.jadwal for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "pengumuman_lihat" on public.pengumuman;
create policy "pengumuman_lihat" on public.pengumuman for select using (auth.role() = 'authenticated');
drop policy if exists "pengumuman_admin" on public.pengumuman;
create policy "pengumuman_admin" on public.pengumuman for all using (public.is_admin()) with check (public.is_admin());
