-- ===== Privasi lokasi sekolah =====
-- Anggota (role authenticated) tidak boleh membaca kolom lat dan lng di tabel sesi.
-- Server (service_role) tetap bisa, karena memakai akses penuh.
-- Jalankan di Supabase → SQL Editor. Aman dijalankan ulang.

revoke select on public.sesi from authenticated;
grant select (id, nama, tanggal, jam_buka, jam_telat, jam_tutup, radius, dibuat_oleh, created_at)
  on public.sesi to authenticated;
-- Admin tetap bisa menambah sesi (kolom lat dan lng hanya ditulis, tidak dibaca)
grant insert on public.sesi to authenticated;
grant update, delete on public.sesi to authenticated;
