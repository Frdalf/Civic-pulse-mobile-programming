# Profiling 16 ms — Civic Pulse (Orang 1, Minggu 4)

Target: setiap frame ≤ 16,67 ms (60 FPS) di **JS thread** dan **UI thread** saat
scroll daftar 50+ laporan dan saat mengetik di kotak pencarian.

## 1. Cara mengukur

1. Isi data uji: jalankan [`supabase-seed-profiling.sql`](supabase-seed-profiling.sql) (60 laporan).
2. Jalankan app **mode produksi** agar angka tidak terdistorsi mode dev:
   `npx expo start --no-dev --minify`, lalu buka di HP fisik.
3. Buka dev menu (goyang HP) → **Perf Monitor**. Catat FPS JS & UI.
4. Skenario A — **scroll**: tab Laporan, scroll cepat atas → bawah 3 kali.
5. Skenario B — **search**: ketik `jalan rusak lubang` dengan cepat di kotak pencarian.
6. Skenario C — **form**: ketik deskripsi 50 karakter di tab Lapor.
7. React DevTools Profiler (`j` di terminal expo → Profiler): rekam skenario B,
   catat jumlah render komponen `Chip` dan `ReportListItem` per ketikan.
8. Ulangi di commit **sebelum** (`git checkout b15c60d`) dan **sesudah** optimasi.

## 2. Hasil pengukuran (diisi manual)

HP uji: `____________` (model, RAM, versi Android)

| Skenario | FPS JS sebelum | FPS JS sesudah | FPS UI sebelum | FPS UI sesudah |
|---|---|---|---|---|
| A. Scroll 60 laporan | | | | |
| B. Ketik di search | | | | |
| C. Ketik deskripsi form | | | | |

| Profiler (skenario B, per 1 ketikan) | Sebelum | Sesudah |
|---|---|---|
| Render `Chip` | | |
| Render `ReportListItem` | | |
| Render `FlatList` | | |

Screenshot: `docs/screenshots/perf-*.png`

## 3. Analisis & perubahan yang dilakukan

| Masalah (sebelum) | Dampak | Perbaikan | File |
|---|---|---|---|
| Chip filter menerima arrow function inline `() => toggle(cat)` | 12 chip render ulang di **setiap ketikan** search karena `React.memo` selalu gagal (prop `onPress` baru) | Chip menerima `value` + handler stabil `onPress(value)`; `toggleCategory` membaca kategori aktif dari `getState()` sehingga dependensinya hanya `setFilter` | `Chip.tsx`, `useReportListControls.ts`, `reports.tsx` |
| 7 chip kategori di form lapor juga inline | Render ulang setiap ketikan deskripsi | `selectCategory` stabil di `useCreateReport` | `useCreateReport.ts`, `create.tsx` |
| `ListEmptyComponent` dibuat ulang tiap render | FlatList menerima prop baru → ikut render ulang per ketikan | `useMemo` | `reports.tsx`, `vault.tsx` |
| Style titik kategori inline `{ backgroundColor }` | Objek baru tiap render item | `CATEGORY_DOT` via `StyleSheet.create` sekali | `categoryStyles.ts` |
| `readableTextOn` & `borderColor` dihitung tiap render Chip | Kecil, tapi berulang 12× | `useMemo` | `Chip.tsx` |
| Format tanggal WIB di detail tiap render | Kecil | `useMemo` berdasar `createdAt` | `report/[id].tsx` |
| FlatList memakai default (render awal 10, window 21) | Banyak sel di luar layar tetap dirender | `initialNumToRender=10`, `maxToRenderPerBatch=8`, `windowSize=7`, `removeClippedSubviews` (Android) | `reports.tsx`, `vault.tsx` |

**Tidak diubah, dengan alasan:**
- `getItemLayout` — tinggi item laporan/vault **tidak tetap** (deskripsi 1–2 baris, skala
  font aksesibilitas). Memaksakan tinggi tetap akan memotong teks saat font diperbesar.
- Store — audit menunjukkan **26/26** pemakaian store sudah memakai precision selector;
  selector multi-field sudah memakai `useShallow`. Tidak ada `useXStore()` tanpa selector.
- Animasi (Fase 2) sudah berjalan di UI thread (reanimated, hanya `transform`/`opacity`/warna),
  jadi tidak membebani JS thread saat scroll.

## 4. Kesimpulan

_Diisi setelah pengukuran: apakah semua skenario ≥ 58 FPS di JS & UI thread._
