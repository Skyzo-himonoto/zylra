-- ===== Migrasi tahap 3: Checklist barang per kegiatan =====
-- Jalankan di Supabase → SQL Editor. Aman dijalankan ulang.

create table if not exists public.checklist_item (
  id uuid primary key default gen_random_uuid(),
  jadwal_id uuid not null references public.jadwal(id) on delete cascade,
  nama text not null check (char_length(nama) between 1 and 80),
  created_at timestamptz not null default now()
);

create table if not exists public.checklist_centang (
  item_id uuid not null references public.checklist_item(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (item_id, user_id)
);

alter table public.checklist_item enable row level security;
alter table public.checklist_centang enable row level security;

-- item: semua yang login bisa lihat; hanya admin menambah/hapus
drop policy if exists "item_lihat" on public.checklist_item;
create policy "item_lihat" on public.checklist_item for select using (auth.role() = 'authenticated');
drop policy if exists "item_admin" on public.checklist_item;
create policy "item_admin" on public.checklist_item for all using (public.is_admin()) with check (public.is_admin());

-- centang: lihat dan atur centang milik sendiri (admin bisa melihat semua)
drop policy if exists "centang_lihat" on public.checklist_centang;
create policy "centang_lihat" on public.checklist_centang for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "centang_kelola" on public.checklist_centang;
create policy "centang_kelola" on public.checklist_centang for insert with check (user_id = auth.uid());
drop policy if exists "centang_hapus" on public.checklist_centang;
create policy "centang_hapus" on public.checklist_centang for delete using (user_id = auth.uid());

grant select, insert, delete on public.checklist_centang to authenticated;
grant select, insert, update, delete on public.checklist_item to authenticated;
grant all on public.checklist_item, public.checklist_centang to service_role;
