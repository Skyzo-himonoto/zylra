-- ===== Tahap 4: koreksi absen manual + riwayat tindakan =====
-- Jalankan di Supabase → SQL Editor sekali. Aman dijalankan ulang.

-- 1. Absen manual: tidak terikat sesi, dan mencatat alasan serta pencatatnya
alter table public.absen alter column sesi_id drop not null;
alter table public.absen add column if not exists keterangan text;
alter table public.absen add column if not exists dicatat_oleh uuid references public.profiles(id);

drop policy if exists "absen_admin_manual" on public.absen;
create policy "absen_admin_manual" on public.absen for insert
  with check (public.is_admin() and metode = 'Manual' and sesi_id is null);
drop policy if exists "absen_admin_hapus_manual" on public.absen;
create policy "absen_admin_hapus_manual" on public.absen for delete
  using (public.is_admin() and metode = 'Manual');

grant insert, delete on public.absen to authenticated;

-- 2. Riwayat tindakan (dicatat otomatis oleh database, tidak bisa diubah klien)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  waktu timestamptz not null default now(),
  pelaku_id uuid,
  pelaku_nama text not null default 'Sistem',
  tabel text not null,
  aksi text not null,
  ringkasan text not null default ''
);
alter table public.audit_logs enable row level security;
drop policy if exists "audit_lihat" on public.audit_logs;
create policy "audit_lihat" on public.audit_logs for select using (public.is_admin());
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;

create or replace function public.catat_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  pid uuid := auth.uid();
  pnama text;
  rec jsonb;
begin
  if pid is not null then
    select nama into pnama from public.profiles where id = pid;
  end if;
  rec := to_jsonb(coalesce(new, old));
  insert into public.audit_logs (pelaku_id, pelaku_nama, tabel, aksi, ringkasan)
  values (
    pid,
    coalesce(nullif(pnama, ''), 'Sistem'),
    tg_table_name,
    tg_op,
    left(coalesce(rec->>'judul', rec->>'nama', '') || coalesce(' · ' || (rec->>'status'), ''), 160)
  );
  return coalesce(new, old);
end;
$$;

drop trigger if exists audit_izin on public.izin;
create trigger audit_izin after insert or update or delete on public.izin for each row execute function public.catat_audit();
drop trigger if exists audit_kas on public.kas;
create trigger audit_kas after insert or update or delete on public.kas for each row execute function public.catat_audit();
drop trigger if exists audit_pengumuman on public.pengumuman;
create trigger audit_pengumuman after insert or update or delete on public.pengumuman for each row execute function public.catat_audit();
drop trigger if exists audit_jadwal on public.jadwal;
create trigger audit_jadwal after insert or update or delete on public.jadwal for each row execute function public.catat_audit();
drop trigger if exists audit_absen on public.absen;
create trigger audit_absen after insert or update or delete on public.absen for each row execute function public.catat_audit();
drop trigger if exists audit_checklist on public.checklist_item;
create trigger audit_checklist after insert or update or delete on public.checklist_item for each row execute function public.catat_audit();
