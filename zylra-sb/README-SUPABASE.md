# Zylra: migrasi ke Supabase (tahap 1)

## Langkah
1. Buat project di supabase.com (region Singapore atau Tokyo).
2. Authentication → Providers → Email: aktifkan. Untuk tes cepat, matikan "Confirm email".
3. SQL Editor → tempel isi `supabase/schema.sql` → Run.
4. Project Settings → API: salin **Project URL** dan **anon key**.
5. Vercel → Environment Variables: tambahkan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Lalu redeploy.
6. Jadikan admin (sekali): SQL Editor → `update public.profiles set role='admin' where email='emailmu@gmail.com';`

## Status tahap 1
- Login, daftar, logout, dan halaman Home: sudah pindah ke Supabase.
- Absen, Rekap, Jadwal, Pengumuman, Akun, dan Admin Sesi masih memakai Firebase, jadi **belum berfungsi** sampai tahap 2.
- API `/api/absen` dan `/api/sesi/qr` masih untuk Firebase dan akan diganti di tahap 2.
