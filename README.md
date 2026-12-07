# Civic Pulse

Aplikasi mobile pelaporan infrastruktur kota yang rusak dan peringatan dini bencana berbasis komunitas.
Tugas Besar Pemrograman Mobile, Informatika Universitas Muhammadiyah Malang.

## Latar belakang — SDG 11 (Sustainable Cities and Communities)

Jalan berlubang, lampu jalan mati, drainase tersumbat, dan zona rawan banjir/longsor sering terlambat
ditangani karena laporannya tersebar dan tidak terdokumentasi. Civic Pulse memberi warga satu tempat
untuk **melaporkan masalah lengkap dengan foto dan lokasi GPS**, **memantau status penanganan**, dan
**menerima peringatan saat memasuki zona rawan bencana**. Ini mendukung target SDG 11.3 (perencanaan
partisipatif) dan 11.5 (mengurangi dampak bencana).

## Fitur

| Fitur | Keterangan |
|---|---|
| Autentikasi | Daftar/masuk via Supabase Auth; token di `expo-secure-store`; sesi dipulihkan saat app dibuka (tetap tersimpan saat offline) |
| Lapor masalah | Kategori, deskripsi, foto kamera (izin diminta saat dibutuhkan), lokasi GPS otomatis |
| Daftar laporan | Pencarian *debounce* 300 ms (RxJS), filter kategori & status, realtime update, 2 kolom saat landscape |
| Detail laporan | Foto, status, lokasi; tata letak kiri-kanan di layar lebar |
| Peta & zona rawan | `react-native-maps`, poligon zona, peringatan saat pengguna masuk zona |
| Document Vault | Simpan dokumen pribadi secara privat di penyimpanan aplikasi |
| UX & kualitas | Skeleton loader, state kosong/error/offline, ErrorBoundary, animasi Reanimated, aksesibilitas (label, target ≥ 44 px, kontras ≥ 4.5:1) |

## Tech stack

React Native 0.88 · **Expo SDK 58** · TypeScript strict · Expo Router · Zustand · RxJS ·
React Native Reanimated 4 · react-native-maps · Supabase (Auth, Postgres, Storage, Realtime) ·
Jest + React Native Testing Library · EAS Build.

## Arsitektur

Alur data satu arah (UDF): layar hanya merender dan memanggil hook; hook memegang logika dan side effect;
store Zustand menjadi satu-satunya sumber state; service membungkus I/O.

```mermaid
flowchart LR
  subgraph UI["app/ (Expo Router screens)"]
    S[Screen]
  end
  subgraph Logic["src/hooks"]
    H[Custom hooks<br/>useReportFilter · useCreateReport · useVault]
  end
  subgraph State["src/store (Zustand)"]
    Z[(useAuthStore<br/>useReportStore<br/>useZoneStore)]
  end
  subgraph IO["src/services"]
    SB[Supabase client]
    SS[SecureStore]
    FS[File vault]
    CAM[Kamera & lokasi]
  end
  S -- event --> H
  H -- action --> Z
  Z -- selector --> S
  H --> SB & SS & FS & CAM
  SB <--> CLOUD[(Supabase<br/>Postgres · Storage · Realtime)]
```

## Struktur folder

```
app/              Screen Expo Router (tipis: UI + panggil hook)
  (auth)/         login, register
  (tabs)/         laporan, peta, vault, profil
src/components    Komponen UI (ui/, map/)
src/hooks         Custom hooks (logika & side effect + cleanup)
src/store         Zustand stores (UDF, immutable)
src/services      Supabase, secure storage, file vault, kamera, error mapping
src/utils         Fungsi murni (wajib dites)
src/types         Type global
src/constants     Warna, kategori, konfigurasi, data dummy
__tests__         Unit & integration test
jest/             Mock Jest (reanimated)
docs/             Skema SQL, audit checklist, profiling, bukti prompt
```

## Instalasi

Prasyarat: Node.js LTS, npm, akun [Supabase](https://supabase.com), Expo Go atau HP Android.

```bash
git clone <url-repo> && cd civic-pulse
npm install
cp .env.example .env
```

Isi `.env` (file ini **tidak** di-commit):

| Variabel | Sumber |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon` public key |
| `GOOGLE_MAPS_ANDROID_API_KEY` | Google Cloud Console → Maps SDK for Android (hanya untuk build APK) |

Tanpa `.env` aplikasi tetap berjalan dengan data dummy.

### Menyiapkan database Supabase

Jalankan di **SQL Editor** Supabase, berurutan:

1. [docs/supabase-schema.sql](docs/supabase-schema.sql) — tabel, RLS, realtime, bucket storage.
2. [docs/supabase-seed-zones.sql](docs/supabase-seed-zones.sql) — 5 zona rawan bencana di Malang.
3. (Opsional) [docs/supabase-seed-profiling.sql](docs/supabase-seed-profiling.sql) — 60 laporan untuk uji performa.

## Menjalankan

```bash
npx expo start      # scan QR dengan Expo Go
```

| Perintah | Fungsi |
|---|---|
| `npm run typecheck` | Cek TypeScript (`tsc --noEmit`) |
| `npm run lint` | ESLint (`expo lint`) |
| `npm run format` | Prettier |

## Testing

```bash
npm test                # semua test
npm run test:coverage   # dengan laporan coverage (folder coverage/)
```

Cakupan: fungsi utilitas, store (immutabilitas & aksi), service error mapping, serta integration test
UI untuk form lapor, daftar laporan (debounce 300 ms), dan Document Vault.

## Build APK (EAS)

Konfigurasi ada di [eas.json](eas.json) (profil `preview` menghasilkan `.apk`, `production` menghasilkan `.aab`).
Nilai env tidak disimpan di repo; daftarkan ke EAS sekali:

```bash
npx eas-cli login
npx eas-cli init                      # menautkan proyek ke akun Expo (sekali)
npx eas-cli env:create --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value "<url>" --visibility plaintext
npx eas-cli env:create --environment preview --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "<anon-key>" --visibility sensitive
npx eas-cli env:create --environment preview --name GOOGLE_MAPS_ANDROID_API_KEY --value "<maps-key>" --visibility secret
npx eas-cli build -p android --profile preview
```

Setelah build selesai, unduh APK dari tautan yang diberikan dan pasang di HP Android.
Batasi API key Google Maps ke package `id.ac.umm.civicpulse` + SHA-1 dari `npx eas-cli credentials`.

## Dokumentasi tambahan

- [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) — aturan arsitektur & kepemilikan file
- [docs/audit-checklist.md](docs/audit-checklist.md) — Architect's Audit Protocol
- [docs/profiling.md](docs/profiling.md) — panduan profiling 16 ms / FPS
- [docs/prompts/](docs/prompts/) — bukti master prompting

## Tim

| Peran | Nama | Tanggung jawab |
|---|---|---|
| Orang 1 — Lead Architect, Security & Frontend | Farid (Frdalf) | Arsitektur, navigasi & auth gate, keamanan (SecureStore, izin), UI/UX, skeleton, animasi, aksesibilitas, optimasi render, audit, testing UI, rilis APK |
| Orang 2 — Lead Spatial, Hardware & Data | Ismaildwi24 | Store & hooks data, RxJS filter, integrasi Supabase & realtime, peta & zona rawan, vault service, test logika |

## Git

Branch `main` (stabil) dan branch fitur `feat/o1-*` / `feat/o2-*`, `perf/*`, `docs/*`, `test/*`, `chore/*`.
Commit memakai Conventional Commits; merge lewat Pull Request.
