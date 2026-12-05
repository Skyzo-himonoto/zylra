-- ===== Kode undangan untuk naik peran (sekretaris, bendahara, admin) =====
-- Jalankan di Supabase → SQL Editor sekali. Aman dijalankan ulang.

-- Daftar kode: satu kode untuk satu peran, sekali pakai
create table if not exists public.kode_peran (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  peran text not null check (peran in ('sekretaris','bendahara','admin')),
  dibuat_oleh uuid references public.profiles(id),
  dipakai_oleh uuid references public.profiles(id),
  dipakai_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.kode_peran enable row level security;
drop policy if exists "kode_peran_admin" on public.kode_peran;
create policy "kode_peran_admin" on public.kode_peran for select using (public.is_admin());
grant select on public.kode_peran to authenticated;

-- Admin membuat kode baru untuk peran tertentu (otomatis)
create or replace function public.buat_kode_peran(peran_baru text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare k text := upper(encode(gen_random_bytes(5), 'hex'));
begin
  if not public.is_admin() then raise exception 'Hanya admin.'; end if;
  if peran_baru not in ('sekretaris','bendahara','admin') then raise exception 'Peran tidak valid.'; end if;
  insert into public.kode_peran (kode, peran, dibuat_oleh) values (k, peran_baru, auth.uid());
  return k;
end;
$$;

-- Anggota memasukkan kode: perannya langsung berubah
create or replace function public.pakai_kode_peran(kode_masuk text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  rec public.kode_peran%rowtype;
  nama_saya text;
begin
  if auth.uid() is null then raise exception 'Belum login.'; end if;
  select * into rec from public.kode_peran
  where kode = upper(trim(kode_masuk)) and dipakai_oleh is null
  for update;
  if not found then raise exception 'Kode tidak valid atau sudah dipakai.'; end if;

  update public.profiles set role = rec.peran where id = auth.uid();
  update public.kode_peran set dipakai_oleh = auth.uid(), dipakai_at = now() where id = rec.id;

  select nama into nama_saya from public.profiles where id = auth.uid();
  insert into public.audit_logs (pelaku_id, pelaku_nama, tabel, aksi, ringkasan)
  values (auth.uid(), coalesce(nullif(nama_saya, ''), 'Anggota'), 'akun', 'UPDATE', 'memakai kode undangan menjadi ' || rec.peran);
  return rec.peran;
end;
$$;

grant execute on function public.buat_kode_peran(text) to authenticated;
grant execute on function public.pakai_kode_peran(text) to authenticated;
