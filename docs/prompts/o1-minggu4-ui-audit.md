# Bukti Master Prompting — Orang 1 (Minggu 4 · P12–P13)

- **Peran:** Orang 1 — Lead Architect, Security & Frontend
- **Fokus:** Skeleton & fallback, UI responsif + animasi + aksesibilitas, optimasi 16 ms, Architect's Audit Protocol (Check 1 & 2)
- **Tanggal:** 7 Desember 2026
- **Branch:** `feat/o1-skeleton-fallback` (PR #9), `feat/o1-ui-polish` (PR #10), `perf/o1-render` (PR #11), `docs/o1-audit`

---

## 1. Master Prompt

Dikerjakan berurutan per fase; setelah setiap fase AI berhenti, memberi rekomendasi commit,
dan menunggu manusia commit & push sebelum lanjut.

```text
Kamu membantu Orang 1 (Lead Architect, Security & Frontend) di proyek Civic Pulse.
Baca dulu PROJECT_CONTEXT.md — sumber kebenaran struktur folder, aturan arsitektur,
kepemilikan file, dan kontrak types/store/hooks. Patuhi semuanya.

Aturan kerja:
1. Ubah hanya file milik Orang 1 (§4). File Orang 2 tidak diubah; temuan ditulis di laporan.
2. Instal library dengan `npx expo install` agar cocok dengan SDK 58.
3. Jangan mengarang API; cek node_modules/<pkg> dan tipe TypeScript-nya, atau katakan ragu.
4. Tanpa credential/NIK asli. UI Bahasa Indonesia, waktu WIB.
5. JANGAN git commit/push/branch/PR. Di akhir fase berikan branch, daftar file,
   pesan Conventional Commits (bahasa Indonesia) dan perintah git siap salin.

FASE 1 — Skeleton loader (reanimated, UI thread, React.memo) untuk list, detail, vault;
         empty/error/offline state dengan tombol aksi; ErrorBoundary di root.
FASE 2 — Responsif rotasi (useWindowDimensions, 2 kolom, detail kiri-kanan, maxWidth 720);
         animasi reanimated (tombol scale 0.96, FadeInDown ≤10 item, transisi warna chip,
         FadeIn foto); safe area & keyboard; aksesibilitas (role/label/hint, ≥44 px,
         kontras ≥4.5:1, font scaling).
FASE 3 — Optimasi 16 ms: precision selector + useShallow, React.memo props stabil,
         useCallback/useMemo, tuning FlatList, hindari style inline, profiling FPS.
FASE 4 — Lengkapi docs/audit-checklist.md Check 1 (telusuri setiap await) & Check 2
         (per layar), jangan ubah Check 3 Orang 2, tambah Ringkasan, simpan prompt ini.
```

---

## 2. Ringkasan Jawaban AI per Fase

| Fase | Hasil utama |
|---|---|
| 1 | `Skeleton` (pulse `withRepeat`, `cancelAnimation` saat unmount, hormati *reduce motion*); skeleton list/detail/vault; `StateView` empty/error dengan aksi (Buat laporan pertama, Reset filter, Coba lagi, Kembali); vault memisahkan `loadError` dari error aksi; `ErrorBoundary` memakai konvensi Expo Router + `CrashScreen`. |
| 2 | `useResponsiveLayout`; laporan 2 kolom (key FlatList berubah), detail kiri-kanan, form/layar dibatasi 720; tombol scale 0.96, chip `interpolateColor`, item `FadeInDown` bertahap, foto `FadeIn`; kontras: `warningText` 2.45→5.93:1, `readableTextOn` (chip Lampu Mati 1.97→8.45:1) + test kontras; chip `checkbox`/`radio`. |
| 3 | Audit 26 pemakaian store (semua sudah precision selector); temuan utama: 12 chip filter + 7 chip form render ulang setiap ketikan karena handler inline → `Chip` menerima `value` + handler stabil; `ListEmptyComponent` di-memo; `CATEGORY_DOT` statis; tuning FlatList; panduan profiling + seed 60 laporan. |
| 4 | 8 temuan Check 1 diperbaiki (sesi offline terhapus, izin kamera senyap, error service bahasa Inggris, dll.); Check 2 per layar; baris Orang 1 di Check 3; ringkasan & sisa risiko. |

---

## 3. Koreksi & Keputusan Selama Sesi

| # | Apa yang dikoreksi | Oleh | Alasan |
|---|---|---|---|
| 1 | Template prompt meminta `git checkout dev && git checkout -b ...`, padahal `origin/dev` tertinggal (hanya PR #1; PR #2–#8 di-merge ke `main`) | AI menandai, manusia memutuskan basis `main` | Branch dari `dev` akan memuat kode Minggu 1 dan menimbulkan konflik besar |
| 2 | `expo-doctor` melaporkan `expo` 58.1.x tersedia | AI tidak menaikkan di tengah fase | Upgrade SDK minor di luar lingkup fase; dicatat sebagai `chore(deps)` terpisah |
| 3 | `ReportDetailSkeleton` memakai `height={undefined}` → jatuh ke default 16 px, `aspectRatio` foto tidak berlaku | AI (review sebelum menutup fase) | Bug visual: kotak foto hanya 16 px |
| 4 | Lint React Compiler menolak `sharedValue.value = …` | AI | Diganti `.set()/.get()` (API reanimated 4 yang kompatibel React Compiler), termasuk `Skeleton.tsx` Fase 1 |
| 5 | `setState` sinkron di dalam effect (`useVault`) ditolak lint | AI | Pisah `load()` (setState setelah `await`) dan `reload()` |
| 6 | `usePermission()` mengembalikan objek baru tiap render; dijadikan dependensi `useCallback` | AI | `takePhoto` akan dibuat ulang setiap render → destructure fungsi stabil `request`/`openSettings` |
| 7 | Error Supabase berbentuk objek `{ message }`, bukan selalu `Error` → `isNetworkError` bisa gagal mengenali | AI | `toServiceError` mengekstrak `message` dari objek apa pun; ditambah test |
| 8 | Angka FPS **tidak** diisi oleh AI | Manusia mengukur di HP | AI tidak dapat menjalankan Perf Monitor; angka tidak boleh dikarang |
| 9 | Pemecahan commit per fase & urutan `git add` (mis. `colors.ts` dulu agar tiap commit bisa di-build) | AI mengusulkan, manusia mengeksekusi | Riwayat commit rapi dan setiap commit tetap lolos build |

_Koreksi manual tambahan oleh manusia (isi bila ada):_

| # | Apa yang dikoreksi | Alasan |
|---|---|---|
| | | |

---

## 4. Verifikasi Kualitas

- `npx tsc --noEmit` — 0 error (TypeScript strict).
- `npx expo lint` — 0 error, 0 warning.
- `npx jest` — 54 test lulus (11 suite).
- `npx expo export --platform android` — bundle berhasil (plugin worklets aktif).
- Uji di HP fisik, screenshot, dan angka FPS: dilakukan manual (lihat `docs/profiling.md`, `docs/screenshots/`).
