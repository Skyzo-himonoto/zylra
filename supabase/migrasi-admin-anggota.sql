-- ===== Admin menambah anggota langsung (tanpa kode undangan) =====
-- Jalankan di Supabase → SQL Editor sekali. Aman dijalankan ulang.

-- Profil dibuat otomatis untuk setiap akun baru (kode undangan tidak lagi diperiksa di sini)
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
