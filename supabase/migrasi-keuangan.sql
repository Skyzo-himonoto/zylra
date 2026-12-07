-- ===== Keuangan: pemasukan & pengeluaran (selain kas anggota) =====
-- Jalankan di Supabase → SQL Editor sekali. Aman dijalankan ulang.

create table if not exists public.keuangan (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null,
  jenis text not null check (jenis in ('Pemasukan','Pengeluaran')),
  kategori text not null check (char_length(kategori) between 1 and 60),
  jumlah int not null check (jumlah > 0),
  keterangan text not null default '' check (char_length(keterangan) <= 200),
  dicatat_oleh uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.keuangan enable row level security;
drop policy if exists "keuangan_kas" on public.keuangan;
create policy "keuangan_kas" on public.keuangan for all
  using (public.boleh('kas')) with check (public.boleh('kas'));

grant select, insert, update, delete on public.keuangan to authenticated;
grant all on public.keuangan to service_role;

drop trigger if exists audit_keuangan on public.keuangan;
create trigger audit_keuangan after insert or update or delete on public.keuangan
  for each row execute function public.catat_audit();
