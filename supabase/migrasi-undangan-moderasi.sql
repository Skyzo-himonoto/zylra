-- ===== Kode undangan otomatis + moderasi chat =====
-- Jalankan di Supabase → SQL Editor sekali. Aman dijalankan ulang.

-- 1. Kode undangan (satu baris, hanya admin yang bisa melihat)
create table if not exists public.kode_undangan (
  id int primary key default 1 check (id = 1),
  kode text not null
);
alter table public.kode_undangan enable row level security;
drop policy if exists "kode_admin" on public.kode_undangan;
create policy "kode_admin" on public.kode_undangan for select using (public.is_admin());

insert into public.kode_undangan (id, kode) values (1, upper(encode(gen_random_bytes(5), 'hex')))
on conflict (id) do nothing;

-- Admin membuat kode baru secara otomatis (kode lama langsung tidak berlaku)
create or replace function public.buat_kode_undangan()
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare baru text := upper(encode(gen_random_bytes(5), 'hex'));
begin
  if not public.is_admin() then raise exception 'Hanya admin.'; end if;
  update public.kode_undangan set kode = baru where id = 1;
  return baru;
end;
$$;
grant execute on function public.buat_kode_undangan() to authenticated;

-- 2. Pendaftaran wajib kode undangan yang benar (dicek di database, tidak bisa dilewati)
create or replace function public.buat_profil_baru()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare kode_benar text;
begin
  select kode into kode_benar from public.kode_undangan where id = 1;
  if kode_benar is null or upper(coalesce(new.raw_user_meta_data->>'kode', '')) <> kode_benar then
    raise exception 'Kode undangan tidak valid.' using errcode = 'P0001';
  end if;
  insert into public.profiles (id, nama, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'nama', ''), coalesce(new.email, ''), 'anggota')
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 3. Log moderasi: penghapusan pesan chat ikut tercatat
drop trigger if exists audit_chat_pesan on public.chat_pesan;
create trigger audit_chat_pesan after delete on public.chat_pesan for each row execute function public.catat_audit();
