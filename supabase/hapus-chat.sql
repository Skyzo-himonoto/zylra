-- ===== Hapus fitur chat dari database =====
-- Jalankan di Supabase → SQL Editor sekali.
drop table if exists public.chat_laporan cascade;
drop table if exists public.chat_pesan cascade;
drop table if exists public.chat_anggota cascade;
drop table if exists public.chat_room cascade;
drop function if exists public.boleh_lihat_room(uuid);
