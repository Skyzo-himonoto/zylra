-- ===== Hak akses per peran (admin, sekretaris, bendahara, anggota) =====
-- Jalankan di Supabase → SQL Editor sekali. Aman dijalankan ulang.

create or replace function public.boleh(fitur text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when public.peran_saya() = 'admin' then true
    when public.peran_saya() = 'sekretaris' then fitur in ('izin','absen','rekap','jadwal','pengumuman','riwayat')
    when public.peran_saya() = 'bendahara' then fitur in ('kas')
    else false
  end
$$;
grant execute on function public.boleh(text) to authenticated;

-- Profil: anggota lihat diri sendiri; bendahara & sekretaris lihat daftar nama untuk fiturnya
drop policy if exists "profil_lihat" on public.profiles;
create policy "profil_lihat" on public.profiles for select
  using (auth.uid() = id or public.boleh('kas') or public.boleh('absen'));

-- Izin
drop policy if exists "izin_lihat" on public.izin;
create policy "izin_lihat" on public.izin for select using (user_id = auth.uid() or public.boleh('izin'));
drop policy if exists "izin_admin_putuskan" on public.izin;
create policy "izin_admin_putuskan" on public.izin for update using (public.boleh('izin')) with check (public.boleh('izin'));

-- Absen: rekap semua anggota, dan koreksi manual
drop policy if exists "absen_lihat" on public.absen;
create policy "absen_lihat" on public.absen for select using (auth.uid() = user_id or public.boleh('rekap'));
drop policy if exists "absen_admin_manual" on public.absen;
create policy "absen_admin_manual" on public.absen for insert
  with check (public.boleh('absen') and metode = 'Manual' and sesi_id is null);
drop policy if exists "absen_admin_hapus_manual" on public.absen;
create policy "absen_admin_hapus_manual" on public.absen for delete
  using (public.boleh('absen') and metode = 'Manual');

-- Kas
drop policy if exists "kas_lihat" on public.kas;
create policy "kas_lihat" on public.kas for select using (user_id = auth.uid() or public.boleh('kas'));
drop policy if exists "kas_admin" on public.kas;
create policy "kas_admin" on public.kas for all using (public.boleh('kas')) with check (public.boleh('kas'));

-- Jadwal dan pengumuman
drop policy if exists "jadwal_admin" on public.jadwal;
create policy "jadwal_admin" on public.jadwal for all using (public.boleh('jadwal')) with check (public.boleh('jadwal'));
drop policy if exists "pengumuman_admin" on public.pengumuman;
create policy "pengumuman_admin" on public.pengumuman for all using (public.boleh('pengumuman')) with check (public.boleh('pengumuman'));

-- Riwayat tindakan
drop policy if exists "audit_lihat" on public.audit_logs;
create policy "audit_lihat" on public.audit_logs for select using (public.boleh('riwayat'));
