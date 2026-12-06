-- ===== Keamanan R2 & R4 (Phase 0) =====
-- Jalankan di Supabase → SQL Editor sekali. Aman dijalankan ulang.

-- R2: hapus sisa kode undangan lama (sudah tidak dipakai di aplikasi)
drop function if exists public.buat_kode_undangan();
drop table if exists public.kode_undangan;

-- R4: kode peran tidak boleh menurunkan admin, dan tidak boleh dipakai untuk turun peran
create or replace function public.pakai_kode_peran(kode_masuk text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  rec public.kode_peran%rowtype;
  nama_saya text;
  peran_sekarang text;
begin
  if auth.uid() is null then raise exception 'Belum login.'; end if;

  select * into rec from public.kode_peran
  where kode = upper(trim(kode_masuk)) and dipakai_oleh is null
  for update;
  if not found then raise exception 'Kode tidak valid atau sudah dipakai.'; end if;

  select role, nama into peran_sekarang, nama_saya from public.profiles where id = auth.uid();
  if peran_sekarang = 'admin' and rec.peran <> 'admin' then
    raise exception 'Peran admin tidak bisa diturunkan lewat kode.';
  end if;
  if peran_sekarang = rec.peran then
    raise exception 'Kamu sudah memiliki peran ini.';
  end if;

  update public.profiles set role = rec.peran where id = auth.uid();
  update public.kode_peran set dipakai_oleh = auth.uid(), dipakai_at = now() where id = rec.id;

  insert into public.audit_logs (pelaku_id, pelaku_nama, tabel, aksi, ringkasan)
  values (auth.uid(), coalesce(nullif(nama_saya, ''), 'Anggota'), 'akun', 'UPDATE', 'memakai kode undangan menjadi ' || rec.peran);
  return rec.peran;
end;
$$;

grant execute on function public.pakai_kode_peran(text) to authenticated;
