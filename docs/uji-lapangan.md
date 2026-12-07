# Uji Skenario Lapangan — Civic Pulse (Orang 2, Minggu 5)

Dokumen ini menjadi panduan dan lembar pencatatan hasil pengujian fisik di perangkat
(Expo Go / APK EAS Build) untuk fitur LBS, Geofencing, Kamera + Watermark, Scoped Storage,
Offline Queue, dan Optimasi Peta milik **Orang 2**.

> **Catatan integritas:** Kolom **Hasil & Bukti** hanya diisi berdasarkan pengujian nyata di
> perangkat fisik (tidak boleh dikarang). Simpan tangkapan layar ke `docs/screenshots/`.

---

## 1. Identitas Perangkat Uji

| Item | Perangkat 1 (Orang 2) | Perangkat 2 (Orang 1) |
|---|---|---|
| Model HP | `____________` | `____________` |
| Versi OS (Android / iOS) | `____________` | `____________` |
| Mode Build (Expo Go / APK EAS) | `____________` | `____________` |
| Tanggal Pengujian | `____________` | `____________` |

---

## 2. Daftar Skenario Pengujian Lapangan

### Skenario 1 — Geofencing Area Rawan Bencana (Masuk Zona)
- **Target modul:** `src/utils/geofence.ts`, `src/hooks/useGeofence.ts`, `src/components/map/ZoneCircle.tsx`, `app/(tabs)/map.tsx`.
- **Koordinat 5 zona referensi (Malang):**
  - Bantaran Sungai Brantas (Jodipan): `-7.9839, 112.6378` (radius 400 m, risiko `tinggi`)
  - Kawasan Tebing Rajabasa (Klojen): `-7.9712, 112.6285` (radius 300 m, risiko `sedang`)
  - Koridor Genangan Suhat: `-7.9431, 112.6180` (radius 500 m, risiko `tinggi`)
  - Sesar Batuan Vulkanik Sukun: `-7.9985, 112.6190` (radius 600 m, risiko `rendah`)
  - Bantaran Kali Mewek (Tunjungsekar): `-7.9315, 112.6412` (radius 350 m, risiko `sedang`)
- **Langkah uji:**
  1. Buka tab **Peta** dan pastikan 5 lingkaran zona rawan tampil sesuai warna risiko.
  2. Bergerak memasuki salah satu radius zona di atas (atau uji simulasi *Mock Location* di Developer Options Android pada koordinat zona).
  3. Diam beberapa detik di dalam zona, lalu keluar dari radius zona dan masuk kembali.
- **Kriteria lulus:**
  - Dialog peringatan `⚠️ Peringatan Zona Rawan Bencana` muncul **1 kali** saat pertama memasuki zona (tidak berulang/spam saat diam di dalam zona).
  - Banner merah `🚨 Anda berada di dalam zona: ...` tampil di bagian atas peta selama masih berada di dalam radius.
  - Banner menghilang saat keluar dari zona, dan peringatan muncul lagi hanya ketika masuk kembali.
- **Bukti screenshot:** `docs/screenshots/lapangan-geofence.png`
- **Status:** `[ ] Lulus` / `[ ] Gagal` — Catatan: `____________`

---

### Skenario 2 — Ketahanan Offline → Online (Offline Queue & Auto-Flush)
- **Target modul:** `src/hooks/useNetworkStatus.ts`, `src/services/offlineQueue.ts`, `src/hooks/useCreateReport.ts`.
- **Langkah uji:**
  1. Pastikan sudah login di aplikasi.
  2. Aktifkan **Mode Pesawat** (matikan Wi-Fi dan data seluler).
  3. Verifikasi banner merah/kuning status **Offline** tampil secara global di aplikasi.
  4. Buka tab **Lapor**, pilih kategori, isi deskripsi (≥ 10 karakter), ambil foto, lalu tekan **Kirim Laporan**.
  5. Cek tab **Laporan** — pastikan laporan baru tetap masuk daftar dengan penanda tertunda (`pendingSync`).
  6. Tutup dan buka ulang aplikasi saat masih offline → pastikan laporan antrean tetap bertahan (dibaca dari `offline_reports_queue.json` di `documentDirectory`).
  7. Matikan **Mode Pesawat** (koneksi internet kembali aktif) dan tunggu beberapa detik.
- **Kriteria lulus:**
  - Aplikasi tidak crash saat kirim laporan dalam kondisi offline; muncul informasi bahwa laporan disimpan di antrean offline.
  - Setelah online kembali, `useNetworkStatus` otomatis memicu `offlineQueue.flush()`: foto terunggah ke bucket `report-photos`, laporan tersimpan ke tabel `public.reports`, dan penanda tertunda hilang.
- **Bukti screenshot:** `docs/screenshots/lapangan-offline-queue.png` & `docs/screenshots/lapangan-offline-synced.png`
- **Status:** `[ ] Lulus` / `[ ] Gagal` — Catatan: `____________`

---

### Skenario 3 — Kamera & Foto Laporan Ber-Watermark (Koordinat + WIB)
- **Target modul:** `src/services/camera.ts`, `src/services/watermark.ts`, `src/components/WatermarkBurner.tsx`, `src/utils/watermark.ts`.
- **Langkah uji:**
  1. Buka tab **Lapor**, tunggu koordinat lokasi muncul.
  2. Tekan **Ambil Foto** → izinkan akses kamera saat diminta (*Just-In-Time*).
  3. Ambil foto objek di lapangan, lalu kirim laporan ke Supabase.
  4. Buka **Detail Laporan** dari tab Laporan atau Peta (dan periksa file asli di Supabase Storage → bucket `report-photos`).
- **Kriteria lulus:**
  - Foto berhasil terunggah dan tampil penuh di Detail Laporan.
  - Pada pojok bawah foto tercetak permanen badge watermark berisi `CIVIC PULSE · BUKTI LAPORAN WARGA`, koordinat `lat, long` (6 angka desimal), dan waktu `dd MMM yyyy HH:mm WIB` sesuai waktu Asia/Jakarta.
- **Bukti screenshot:** `docs/screenshots/lapangan-watermark.png`
- **Status:** `[ ] Lulus` / `[ ] Gagal` — Catatan: `____________`

---

### Skenario 4 — Optimasi Peta 60 FPS, Jarak Haversine & Clustering
- **Target modul:** `app/(tabs)/map.tsx`, `src/utils/mapCluster.ts`, `src/utils/haversine.ts`, `src/components/map/ReportMarker.tsx`, `src/components/map/ClusterMarker.tsx`.
- **Langkah uji:**
  1. Pastikan tersedia minimal 2 laporan di area Malang.
  2. Buka tab **Peta**, lakukan *zoom out* (*pinch-in*) lalu lepaskan jari.
  3. Ketuk lingkaran hijau berangka (badge cluster).
  4. Ketuk salah satu marker satuan untuk membuka *callout*, lalu ketuk *callout* untuk masuk Detail Laporan.
  5. Putar perangkat ke mode **landscape** lalu kembali ke **portrait**.
- **Kriteria lulus:**
  - Marker berdekatan bergabung menjadi badge cluster hijau berangka saat *zoom out*.
  - Mengetuk cluster memicu animasi *zoom-in* otomatis hingga marker terpisah satuan.
  - Callout menampilkan jarak Haversine (`m` atau `km`) terhadap lokasi pengguna.
  - Panning, zoom, dan rotasi layar terasa mulus tanpa lag; overlay peta tetap rapi di mode landscape.
- **Bukti screenshot:** `docs/screenshots/lapangan-cluster.png` & `docs/screenshots/lapangan-callout.png`
- **Status:** `[ ] Lulus` / `[ ] Gagal` — Catatan: `____________`

---

### Skenario 5 — Penolakan Izin Runtime Tanpa Crash & Scoped Storage Vault
- **Target modul:** `src/hooks/usePermission.ts`, `src/services/fileVault.ts`, `app/(tabs)/vault.tsx`.
- **Langkah uji:**
  1. Cabut izin lokasi atau kamera dari pengaturan aplikasi HP (atau pilih **Tolak** saat diminta).
  2. Buka tab **Peta** dan tab **Lapor** → coba tekan **Ambil Foto**.
  3. Buka tab **Vault** → tambah 1 dokumen/foto → buka pratinjau → hapus dokumen.
- **Kriteria lulus:**
  - Penolakan izin tidak membuat aplikasi crash; muncul pesan penjelasan berbahasa Indonesia (dan opsi buka Pengaturan jika ditolak permanen).
  - Dokumen di Vault tersimpan privat di `documentDirectory/vault/`, dapat dipratinjau, dan terhapus bersih.
- **Bukti screenshot:** `docs/screenshots/lapangan-permission.png` & `docs/screenshots/lapangan-vault.png`
- **Status:** `[ ] Lulus` / `[ ] Gagal` — Catatan: `____________`

---

### Skenario 6 — Sinkronisasi Real-Time Lintas 2 Perangkat
- **Target modul:** `src/hooks/useRealtimeReports.ts`.
- **Langkah uji:**
  1. Buka aplikasi di HP Orang 1 dan HP Orang 2 (keduanya login dan online).
  2. HP Orang 2 berada di tab **Peta** atau **Laporan**.
  3. HP Orang 1 mengirim 1 laporan baru di tab **Lapor**.
- **Kriteria lulus:**
  - Laporan baru dari HP Orang 1 muncul otomatis di daftar & peta HP Orang 2 dalam hitungan detik tanpa perlu *pull-to-refresh*.
- **Bukti screenshot:** `docs/screenshots/lapangan-realtime.png`
- **Status:** `[ ] Lulus` / `[ ] Gagal` — Catatan: `____________`

---

## 3. Ringkasan Hasil Uji Lapangan

| # | Skenario | Status | Bukti Screenshot |
|---|---|---|---|
| 1 | Masuk Zona Rawan (Geofencing) | ⬜ Belum diisi | `docs/screenshots/lapangan-geofence.png` |
| 2 | Offline → Online (`offlineQueue`) | ⬜ Belum diisi | `docs/screenshots/lapangan-offline-*.png` |
| 3 | Foto Ber-Watermark Koordinat & WIB | ⬜ Belum diisi | `docs/screenshots/lapangan-watermark.png` |
| 4 | Optimasi Peta, Haversine & Clustering | ⬜ Belum diisi | `docs/screenshots/lapangan-cluster.png` |
| 5 | Tolak Izin Tanpa Crash & Document Vault | ⬜ Belum diisi | `docs/screenshots/lapangan-permission.png` |
| 6 | Real-time Lintas 2 HP | ⬜ Belum diisi | `docs/screenshots/lapangan-realtime.png` |

> Setelah seluruh skenario berstatus **Lulus**, centang item `Uji skenario lapangan` pada
> `PROJECT_CONTEXT.md` (Minggu 5 — Orang 2).
