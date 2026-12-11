-- ===== Tahap 6: peringkat, komentar pengumuman, galeri =====
-- Jalankan di Supabase → SQL Editor sekali. Aman dijalankan ulang.

-- 1. Pengaturan aplikasi (saklar fitur, mis. peringkat bisa dimatikan)
create table if not exists public.pengaturan (
  kunci text primary key,
  nilai text not null
);
alter table public.pengaturan enable row level security;
drop policy if exists "pengaturan_lihat" on public.pengaturan;
create policy "pengaturan_lihat" on public.pengaturan for select using (auth.role() = 'authenticated');
drop policy if exists "pengaturan_admin" on public.pengaturan;
create policy "pengaturan_admin" on public.pengaturan for all using (public.is_admin()) with check (public.is_admin());
insert into public.pengaturan (kunci, nilai) values ('peringkat_aktif', 'ya') on conflict (kunci) do nothing;
grant select, insert, update on public.pengaturan to authenticated;

-- 2. Peringkat kehadiran: hanya nama dan jumlah, 30 hari terakhir, bisa dimatikan admin
create or replace function public.peringkat_hadir(hari int default 30)
returns table (nama text, hadir bigint, telat bigint)
language sql
stable
security definer
set search_path = public
as $$
  select p.nama,
         count(*) filter (where a.status = 'Hadir'),
         count(*) filter (where a.status = 'Telat')
  from public.absen a
  join public.profiles p on p.id = a.user_id
  where a.tanggal >= (current_date - hari)
    and exists (select 1 from public.pengaturan s where s.kunci = 'peringkat_aktif' and s.nilai = 'ya')
  group by p.id, p.nama
  order by count(*) filter (where a.status = 'Hadir') desc, count(*) filter (where a.status = 'Telat') asc
  limit 10
$$;
grant execute on function public.peringkat_hadir(int) to authenticated;

-- 3. Komentar pengumuman
create table if not exists public.pengumuman_komentar (
  id uuid primary key default gen_random_uuid(),
  pengumuman_id uuid not null references public.pengumuman(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  nama text not null,
  isi text not null check (char_length(isi) between 1 and 300),
  created_at timestamptz not null default now()
);
alter table public.pengumuman_komentar enable row level security;
drop policy if exists "komentar_lihat" on public.pengumuman_komentar;
create policy "komentar_lihat" on public.pengumuman_komentar for select using (auth.role() = 'authenticated');
drop policy if exists "komentar_tulis" on public.pengumuman_komentar;
create policy "komentar_tulis" on public.pengumuman_komentar for insert with check (user_id = auth.uid());
drop policy if exists "komentar_hapus" on public.pengumuman_komentar;
create policy "komentar_hapus" on public.pengumuman_komentar for delete using (user_id = auth.uid() or public.is_admin());
grant select, insert, delete on public.pengumuman_komentar to authenticated;
grant all on public.pengumuman_komentar to service_role;

-- 4. Galeri: tabel metadata + penyimpanan privat (bucket 'galeri')
create table if not exists public.galeri (
  id uuid primary key default gen_random_uuid(),
  judul text not null default '',
  path text not null unique,
  dibuat_oleh uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.galeri enable row level security;
drop policy if exists "galeri_tabel_lihat" on public.galeri;
create policy "galeri_tabel_lihat" on public.galeri for select using (auth.role() = 'authenticated');
drop policy if exists "galeri_tabel_admin" on public.galeri;
create policy "galeri_tabel_admin" on public.galeri for all using (public.is_admin()) with check (public.is_admin());
grant select on public.galeri to authenticated;
grant insert, delete on public.galeri to authenticated;
grant all on public.galeri to service_role;

insert into storage.buckets (id, name, public) values ('galeri', 'galeri', false) on conflict (id) do nothing;
drop policy if exists "galeri_file_lihat" on storage.objects;
create policy "galeri_file_lihat" on storage.objects for select to authenticated using (bucket_id = 'galeri');
drop policy if exists "galeri_file_unggah" on storage.objects;
create policy "galeri_file_unggah" on storage.objects for insert to authenticated with check (bucket_id = 'galeri' and public.is_admin());
drop policy if exists "galeri_file_hapus" on storage.objects;
create policy "galeri_file_hapus" on storage.objects for delete to authenticated using (bucket_id = 'galeri' and public.is_admin());
