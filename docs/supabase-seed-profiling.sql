-- Data uji profiling (Minggu 4): 60 laporan acak di sekitar Kota Malang.
-- Jalankan di SQL Editor Supabase SETELAH minimal satu akun terdaftar.
-- Hapus kembali setelah profiling:  delete from public.reports where description like '[UJI]%';

insert into public.reports (user_id, category, description, latitude, longitude, status, created_at)
select
  (select id from auth.users order by created_at limit 1),
  (array['jalan_rusak','lampu_mati','drainase','banjir','longsor','pohon_tumbang','lainnya'])[1 + (i % 7)],
  '[UJI] Laporan profiling nomor ' || i ||
    case when i % 2 = 0 then ' dengan deskripsi lebih panjang agar teks memakai dua baris di daftar.' else '' end,
  -7.9666 + (random() - 0.5) * 0.08,
  112.6326 + (random() - 0.5) * 0.08,
  (array['baru','diverifikasi','diproses','selesai'])[1 + (i % 4)],
  now() - (i || ' hours')::interval
from generate_series(1, 60) as i;
