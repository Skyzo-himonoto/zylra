-- ===== Migrasi tahap 2: Izin & sakit, Kas bulanan, Notifikasi push =====
-- Jalankan di Supabase → SQL Editor. Aman dijalankan ulang.

-- IZIN & SAKIT
create table if not exists public.izin (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  nama text not null,
  tanggal date not null,
  jenis text not null check (jenis in ('Izin','Sakit')),
  alasan text not null check (char_length(alasan) between 3 and 300),
  status text not null default 'Menunggu' check (status in ('Menunggu','Disetujui','Ditolak')),
  diputus_oleh uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- KAS BULANAN
create table if not exists public.kas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  nama text not null,
  bulan text not null check (bulan ~ '^[0-9]{4}-[0-9]{2}$'),
  jumlah int not null default 0 check (jumlah >= 0),
  status text not null default 'Belum' check (status in ('Lunas','Belum')),
  created_at timestamptz not null default now(),
  unique (user_id, bulan)
);

-- LANGGANAN PUSH (satu baris per perangkat)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table public.izin enable row level security;
alter table public.kas enable row level security;
alter table public.push_subscriptions enable row level security;

-- izin: lihat milik sendiri (admin semua); ajukan sendiri dengan status Menunggu; admin memutuskan; batalkan sendiri selama Menunggu
drop policy if exists "izin_lihat" on public.izin;
create policy "izin_lihat" on public.izin for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "izin_ajukan" on public.izin;
create policy "izin_ajukan" on public.izin for insert with check (user_id = auth.uid() and status = 'Menunggu');
drop policy if exists "izin_admin_putuskan" on public.izin;
create policy "izin_admin_putuskan" on public.izin for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "izin_batal_sendiri" on public.izin;
create policy "izin_batal_sendiri" on public.izin for delete using (user_id = auth.uid() and status = 'Menunggu');

-- kas: lihat milik sendiri (admin semua); hanya admin menulis
drop policy if exists "kas_lihat" on public.kas;
create policy "kas_lihat" on public.kas for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "kas_admin" on public.kas;
create policy "kas_admin" on public.kas for all using (public.is_admin()) with check (public.is_admin());

-- push: setiap pengguna hanya mengelola langganannya sendiri
drop policy if exists "push_kelola" on public.push_subscriptions;
create policy "push_kelola" on public.push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Izin tabel (tanpa ini muncul "permission denied", error 42501)
grant select, insert, update, delete on public.izin, public.kas, public.push_subscriptions to authenticated;
grant all on public.izin, public.kas, public.push_subscriptions to service_role;
