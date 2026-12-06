# Zylra — dokumentasi setup (Supabase)

Status dan urutan menjalankan database ada di `laporan-phase0-audit.md`.

## Urutan SQL (sekali, di Supabase → SQL Editor)
1. `supabase/schema.sql`
2. `supabase/migrasi-izin-kas-push.sql`
3. `supabase/migrasi-checklist.sql`
4. `supabase/migrasi-privasi-lokasi.sql`
5. `supabase/migrasi-tahap4.sql`
6. `supabase/migrasi-tahap6.sql`
7. `supabase/migrasi-chat.sql`
8. `supabase/migrasi-undangan-moderasi.sql`
9. `supabase/migrasi-admin-anggota.sql`
10. `supabase/migrasi-kode-peran.sql`
11. `supabase/migrasi-hak-akses.sql`
12. `supabase/migrasi-keamanan-r2-r4.sql`

Semua file aman dijalankan ulang.

## Variabel lingkungan (Vercel)
- Config: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_SUBJECT`
- Secret: `SUPABASE_SERVICE_ROLE_KEY`, `QR_SECRET`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`, `SEKOLAH_LAT`, `SEKOLAH_LNG`

Jangan pernah memakai awalan `NEXT_PUBLIC_` untuk kunci rahasia.

## Pengaturan Supabase
- Authentication → Sign In / Providers → Email: **Allow new users to sign up** menyala.
- Confirm email: nyalakan lagi sebelum launching, dengan SMTP sendiri.
- Authentication → URL Configuration: Site URL `https://zylra.vercel.app`, Redirect URL `https://zylra.vercel.app/reset/ubah`.
- Authentication → Rate Limits dan Attack Protection: lihat `langkah-r3-rotasi-kunci.md`.

## Cron
- `vercel.json`: pengingat harian pukul 13.00 WIB (`/api/cron/pengingat`).

## Catatan
- Notifikasi push untuk iOS hanya berfungsi setelah aplikasi dipasang ke layar utama.
- Setelah VAPID diganti, semua pengguna harus mengaktifkan ulang notifikasi.
