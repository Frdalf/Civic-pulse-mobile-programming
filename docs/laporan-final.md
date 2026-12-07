# LAPORAN TUGAS BESAR PEMROGRAMAN MOBILE
## CIVIC PULSE: Aplikasi Pelaporan Infrastruktur Kota & Peringatan Dini Bencana Berbasis Komunitas (SDG 11)

**Program Studi Informatika — Fakultas Teknik — Universitas Muhammadiyah Malang**  
**Periode Pengembangan:** 14 November – 18 Desember 2026 (Milestone P9–P15)

| Peran | Nama / Akun GitHub | NIM | Fokus Tanggung Jawab |
|---|---|---|---|
| **Orang 1** — Lead Architect, Security & Frontend | Farid Al Farizi (`Frdalf`) | `____________` | Struktur proyek, Zustand UDF, keamanan (`SecureStore` & Auth), UI/UX non-peta, animasi, aksesibilitas, audit Check 1–2, EAS Build |
| **Orang 2** — Lead Spatial, Hardware & Data | Ismail (`Ismaildwi24`) | `____________` | Peta interaktif, LBS adaptif, Haversine, Geofencing, kamera & watermark, Scoped Storage Vault, RxJS filter, Realtime, Offline Queue, optimasi peta 60 FPS, audit Check 3 |

> **Catatan sebelum ekspor PDF:** Lengkapi kolom NIM, masukkan angka hasil pengukuran FPS nyata dari `docs/profiling.md`, hasil uji fisik dari `docs/uji-lapangan.md`, serta lampirkan tangkapan layar dari `docs/screenshots/`.

---

## BAB I — PENDAHULUAN & KESELARASAN SDG 11

### 1.1 Latar Belakang
Pertumbuhan penduduk perkotaan di wilayah Kota dan Kabupaten Malang meningkatkan tekanan terhadap infrastruktur publik (jalan rusak, lampu penerangan jalan mati, saluran drainase tersumbat) sekaligus kerentanan terhadap bencana hidrometeorologi dan geologi seperti banjir genangan (misalnya kawasan Soekarno-Hatta dan bantaran Sungai Brantas) serta tanah longsor. Pelaporan warga secara manual sering mengalami kendala ketiadaan bukti lokasi dan waktu yang akurat, lambatnya informasi masuk ke warga sekitar, serta ketergantungan pada koneksi internet yang stabil.

**Civic Pulse** dirancang untuk menjawab persoalan tersebut melalui aplikasi mobile berbasis komunitas yang mendukung **Sustainable Development Goal 11 (SDG 11 — Sustainable Cities and Communities)**, khususnya target peningkatan ketangguhan kota terhadap bencana dan pelibatan partisipatif warga dalam pemeliharaan infrastruktur.

### 1.2 Tujuan & Fitur Utama
Civic Pulse mengimplementasikan 5 fitur wajib dan fitur pendukung sesuai spesifikasi mata kuliah Pemrograman Mobile:
1. **Foto laporan dengan watermark koordinat & waktu WIB** (`lat, long` 6 desimal + `dd MMM yyyy HH:mm WIB` dicetak permanen ke pixel foto).
2. **Scoped Storage Document Vault** (dokumen warga tersimpan terisolasi di direktori privat `Paths.document/vault/`).
3. **Geofencing area rawan bencana** (deteksi radius berbasis Haversine dengan peringatan lokal 1× per masuk zona untuk 5 zona rawan di Malang).
4. **Peta interaktif laporan warga** (marker per kategori, jarak Haversine ke pengguna, lingkaran risiko zona, serta clustering spasial 60 FPS).
5. **Penapisan laporan reaktif berbasis RxJS** (`Subject` → `debounceTime(300)` → `distinctUntilChanged` → `switchMap` dengan pembatalan request lama via `AbortController`).
6. **Fitur pendukung:** enkripsi token & NIK (`expo-secure-store`), izin runtime *Just-In-Time*, sinkronisasi **Supabase Realtime**, ketahanan mode **Offline** (`offlineQueue`), UI responsif rotasi, animasi `react-native-reanimated`, skeleton loader, aksesibilitas WCAG AA, serta jaminan **60 FPS & Zero Memory Leak**.

---

## BAB II — ARSITEKTUR SISTEM & ZUSTAND UNIDIRECTIONAL DATA FLOW

### 2.1 Tech Stack
| Kebutuhan | Library / Teknologi |
|---|---|
| Framework & Bahasa | React Native (`0.88.1`) + Expo SDK `58.1.x` (managed), TypeScript strict |
| Navigasi | Expo Router (`app/`, file-based routing + `Stack.Protected` auth gate) |
| State Management | Zustand `5.x` (Unidirectional Data Flow, immutable) |
| Pemrograman Reaktif | RxJS (`Subject`, `BehaviorSubject`, `combineLatest`, `debounceTime`, `distinctUntilChanged`, `switchMap`) |
| Peta & Lokasi | `react-native-maps`, `expo-location` |
| Hardware & Storage | `expo-image-picker`, `react-native-view-shot`, `expo-file-system`, `expo-secure-store` |
| Jaringan & Animasi | `@react-native-community/netinfo`, `react-native-reanimated`, `react-native-safe-area-context` |
| Backend | Supabase (Auth, PostgreSQL + RLS, Storage bucket `report-photos`, Realtime) |
| Testing & Build | Jest (`jest-expo`), `@testing-library/react-native`, Expo EAS Build (`preview` → APK) |

### 2.2 Separation of Concerns & Struktur Proyek
Kode dipisahkan secara disiplin agar setiap lapisan hanya memiliki satu tanggung jawab:
- `app/` — Screen tipis Expo Router (`(auth)/*`, `(tabs)/*`, `report/[id].tsx`, `_layout.tsx`). Tidak mengandung `fetch`, query database, atau subscription langsung.
- `src/hooks/` — Custom hooks untuk logika bisnis, side effect, dan cleanup (`useLocationTracking`, `useGeofence`, `useReportFilter`, `useRealtimeReports`, `useNetworkStatus`, `usePermission`, `useCreateReport`, `useVault`, `useReportListControls`, `useResponsiveLayout`).
- `src/store/` — 5 Zustand store (`useReportStore`, `useZoneStore`, `useAuthStore`, `useVaultStore`, `useNetworkStore`).
- `src/services/` — Integrasi eksternal (`supabase`, `auth`, `secureStorage`, `reports`, `zones`, `camera`, `watermark`, `fileVault`, `offlineQueue`, `errors`).
- `src/utils/` — Fungsi murni yang diuji unit test (`haversine`, `geofence`, `watermark`, `mapCluster`, `network`).
- `src/components/` — Komponen UI reusable (`ui/*`, `map/*`, `WatermarkBurner.tsx`).

### 2.3 Penerapan Zustand UDF & Precision Selectors
Aliran data bersifat satu arah (*Unidirectional Data Flow*):
```text
UI Event / Realtime / NetInfo → Action Store (Immutable) → Precision Selector → UI Re-render
```
- **Immutabilitas:** seluruh action store membuat salinan array/objek baru (spread, `map`, `filter`) tanpa mutasi langsung — diverifikasi secara otomatis melalui `__tests__/store/immutability.test.ts`.
- **Precision Selectors:** hasil audit mencatat **26/26 pemakaian store** hanya mengambil potongan state yang dibutuhkan (`useReportStore((s) => s.reports)`) atau menggunakan `useShallow` untuk multi-field, sehingga perubahan satu field tidak memicu re-render layar lain.

### 2.4 Implementasi Modul Inti
1. **Keamanan & Autentikasi (`secureStorage.ts`, `auth.ts`, `supabase.ts`):**
   - `persistSession: false` pada klien Supabase memastikan sesi tidak ditulis ke storage tak terenkripsi; token akses/refresh dan NIK disimpan terenkripsi lewat `expo-secure-store`.
   - *Row Level Security (RLS)* di PostgreSQL memastikan hanya pengguna terautentikasi yang dapat membaca laporan/zona dan `INSERT` laporan dibatasi pada `user_id = auth.uid()`.
   - Kredensial Supabase dan Google Maps Android API key dibaca dari environment variable (`.env` / `app.config.ts` / EAS env), tanpa hardcode di repositori.
2. **Pelacakan Lokasi Adaptif & Geofencing (`useLocationTracking.ts`, `haversine.ts`, `geofence.ts`, `useGeofence.ts`):**
   - `watchPositionAsync` menyesuaikan `distanceInterval` secara adaptif berdasarkan kecepatan perangkat: diam (< 1,5 m/s) tiap **5 m**, berjalan (1,5–8 m/s) tiap **20 m**, dan berkendara (≥ 8 m/s) tiap **50 m**.
   - Jarak dihitung dengan rumus lingkaran besar *Haversine* (`haversineKm`). `isInsideZone` mengecek apakah jarak ≤ `radiusMeters`; `useGeofence` menyimpan ID zona aktif sebelumnya di `previouslyInsideRef` agar peringatan lokal hanya muncul **1 kali per masuk zona**.
3. **Kamera & Watermark Pixel (`camera.ts`, `watermark.ts`, `WatermarkBurner.tsx`):**
   - Izin kamera diminta **Just-In-Time** (`usePermission('camera')`) saat pengguna menekan tombol ambil foto.
   - Komponen *off-screen* `WatermarkBurner` merender foto bersama badge koordinat (6 desimal) dan waktu **WIB (UTC+7)**, lalu membakar teks permanen ke berkas JPEG baru menggunakan `react-native-view-shot`. Jika gagal atau timeout, error eksplisit ditampilkan agar foto tanpa watermark tidak lolos diam-diam.
4. **Scoped Storage Document Vault (`fileVault.ts`, `useVault.ts`):**
   - Berkas disalin ke direktori privat `new Directory(Paths.document, 'vault')` via `expo-file-system`, terisolasi dari aplikasi lain, dilengkapi fitur pratinjau native dan penghapusan berkas fisik.
5. **Penapisan Reaktif RxJS (`useReportFilter.ts`):**
   - Input pencarian didorong ke `Subject<string>` → `debounceTime(300)` → `distinctUntilChanged()` → `switchMap(remoteSearch)` yang otomatis membatalkan request server lama lewat `AbortController.abort()`, lalu digabung (`combineLatest`) dengan filter kategori, status, dan `maxDistanceKm`.
6. **Real-Time & Ketahanan Offline (`useRealtimeReports.ts`, `useNetworkStatus.ts`, `offlineQueue.ts`):**
   - Kanal Supabase Realtime (`public:reports`) menerima event `INSERT`/`UPDATE` secara live ke `upsertReport`.
   - Saat offline atau gagal karena jaringan (`isNetworkError`), laporan dan salinan fotonya disimpan di `Paths.document/offline_reports_queue.json` & `offline_photos/` dengan flag `pendingSync: true`. Ketika `NetInfo` mendeteksi internet kembali aktif, `offlineQueue.flush()` otomatis mengunggah foto, menyimpan ke Postgres, mengganti ID sementara via `replaceReport()`, dan menghapus salinan lokal.

---

## BAB III — ARCHITECT'S AUDIT PROTOCOL, PROFILING 16 MS & TESTING

### 3.1 Hasil Architect's Audit Protocol (`docs/audit-checklist.md`)
- **Check 1 — Explicit Error Handling & Permissions:** Seluruh 19 titik `await` milik Orang 1 ditelusuri. Ditemukan **8 temuan** (sesi offline sempat terhapus saat `restoreSession` gagal jaringan, error secure-store & service berbahasa Inggris, izin kamera ditolak senyap tanpa tombol buka Settings, alasan gagal `hydrate` tidak ditampilkan) dan **seluruh 8 temuan telah diperbaiki** pada PR #12.
- **Check 2 — Graceful Fallbacks & Skeleton UI:** Seluruh 8 layar/layout memiliki penanganan kondisi *Loading* (`ReportListItemSkeleton`, `ReportDetailSkeleton`, `VaultListItemSkeleton`), *Empty* (`StateView` dengan tombol aksi), *Error* (`ErrorText` / `StateView` / root `ErrorBoundary` → `CrashScreen`), dan *Offline* (`OfflineBanner` global + data antrean tetap tampil).
- **Check 3 — Unsubscribe & Cleanup (Zero Memory Leak):** Seluruh 12 titik subscription/animasi/timer pada kode Orang 1 dan Orang 2 telah diaudit dan dipastikan memiliki pembersihan eksplisit saat *unmount*:
  - `useLocationTracking`: `subscriptionRef.current.remove()` + `activeRunIdRef` (proteksi race-condition perpindahan tier kecepatan).
  - `useGeofence`: `areIdSetsEqual` guard + `previouslyInsideRef.current.clear()` + `setActiveZones([])`.
  - `useReportFilter`: `subscription.unsubscribe()`, `query$.complete()`, `snapshot$.complete()`, dan `AbortController.abort()`.
  - `useRealtimeReports`: `active = false` + `supabase.removeChannel(channel)`.
  - `useNetworkStatus`: `active = false` + `unsubscribe()` NetInfo.
  - `WatermarkBurner`: `unregister()` + `clearTimeout(captureTimerRef.current)`.
  - `app/_layout.tsx` & `Skeleton.tsx`: `unsubscribe` token refresh dan `cancelAnimation(opacity)`.

### 3.2 Optimasi Performa 60 FPS (16-Millisecond Mandate)
1. **UI Daftar & Form (Orang 1 — PR #10 & #11):**
   - Menghilangkan arrow function inline pada 12 `Chip` filter dan 7 `Chip` form dengan prop `value` + handler stabil agar `React.memo` bekerja 100%.
   - Memoize `ListEmptyComponent`, gaya titik kategori statis (`CATEGORY_DOT`), tuning `FlatList` (`initialNumToRender=10`, `maxToRenderPerBatch=8`, `windowSize=7`, `removeClippedSubviews`), serta animasi `react-native-reanimated` yang berjalan di UI thread.
   - Aksesibilitas WCAG AA (kontras ≥ 4.5:1 diuji otomatis lewat `__tests__/constants/colors.test.ts`, target sentuh ≥ 44 px, dan layout responsif rotasi via `useResponsiveLayout`).
2. **Peta Interaktif (Orang 2 — PR #8):**
   - `ReportMarker`, `ClusterMarker`, dan `ZoneCircle` dibungkus `React.memo` dengan comparator kustom — pergerakan GPS mikro yang tidak mengubah label jarak tidak memicu re-render marker.
   - `tracksViewChanges={false}` dipasang langsung pada `Marker` (menghapus `setTimeout` per marker).
   - Clustering spasial berbasis radius viewport (`src/utils/mapCluster.ts`) dan batas maksimal **50 titik**; pembaruan region hanya dilakukan pada `onRegionChangeComplete`.

### 3.3 Hasil Profiling 16 ms & Uji Lapangan (Diisi dari Pengujian HP Fisik)
> *Salin hasil aktual dari `docs/profiling.md` dan `docs/uji-lapangan.md` setelah pengujian di HP fisik selesai.*

| Skenario Profiling (`docs/profiling.md`) | FPS JS Sebelum | FPS JS Sesudah | FPS UI Sebelum | FPS UI Sesudah |
|---|---|---|---|---|
| A. Scroll 60 laporan | `____` | `____` | `____` | `____` |
| B. Ketik cepat di search RxJS | `____` | `____` | `____` | `____` |
| C. Ketik deskripsi di form lapor | `____` | `____` | `____` | `____` |

*Lampiran tangkapan layar:* `docs/screenshots/perf-*.png` dan `docs/screenshots/lapangan-*.png`.

### 3.4 Hasil Pengujian Otomatis & Kesehatan Proyek
- **`npx expo-doctor`:** ✅ **20/20 checks passed** (Expo SDK `58.1.x`).
- **`npx tsc --noEmit`:** ✅ **0 error** (TypeScript Strict).
- **`npm run lint`:** ✅ **0 error, 0 warning**.
- **`npm test` (Jest + Testing Library):** ✅ **16 test suites lulus, 80 tests lulus**, meliputi:
  - Unit test fungsi murni: `haversine`, `geofence`, `watermark`, `mapCluster`, `network`, `errors`, dan kontras warna `colors`.
  - Unit test Zustand & immutabilitas: `useReportStore`, `useReportStore.load`, `useAuthStore`, `useZoneStore`, `immutability`.
  - Unit test logika filter: `applyReportFilter`.
  - Integration test UI: `createReport.test.tsx`, `reports.test.tsx` (termasuk debounce 300 ms), dan `vault.test.tsx`.

### 3.5 Dokumentasi Vibe Coding (Antigravity IDE)
Pengembangan memanfaatkan Antigravity IDE secara terkendali dengan `PROJECT_CONTEXT.md` sebagai sumber kebenaran kontrak antarmuka. Seluruh bukti master prompting, ringkasan hasil, serta koreksi manusia terdokumentasi di:
- `docs/prompts/o1-minggu4-ui-audit.md` (Orang 1)
- `docs/prompts/o2-minggu4-perf-audit.md` (Orang 2)

---

## BAB IV — INTEGRASI NILAI AL-ISLAM DAN KEMUHAMMADIYAHAN (AIK)

Pengembangan Civic Pulse menginternalisasi tiga nilai utama AIK dalam rekayasa perangkat lunak:

1. **Ikhlas (Niat Kemaslahatan Umum):**
   Civic Pulse dibangun untuk mendukung SDG 11 agar warga Malang dapat saling membantu melaporkan kerusakan fasilitas umum dan mewaspadai area rawan bencana secara terbuka dan kolaboratif, bukan sekadar memenuhi tugas akademik, melainkan menghadirkan manfaat nyata bagi keselamatan masyarakat.
2. **Itqan (Profesional, Teliti, dan Berkesinambungan):**
   Prinsip *itqan* (menyempurnakan pekerjaan sebaik mungkin) diwujudkan melalui standar teknis ketat: TypeScript *strict mode*, arsitektur *Separation of Concerns*, optimasi **16-Millisecond Mandate (60 FPS)**, audit *Zero Memory Leak* (Check 1–3), 80 pengujian otomatis yang lulus 100%, serta kolaborasi Git terstruktur melalui Pull Request dan code review antaranggota.
3. **Amanah (Menjaga Kepercayaan dan Privasi Data Warga):**
   Data sensitif warga seperti token sesi dan NIK dilindungi dengan enkripsi perangkat keras melalui `expo-secure-store`, dokumen pribadi diisolasi dalam *Scoped Storage*, izin kamera/lokasi diminta secara transparan (*Just-In-Time*) tanpa memaksa atau membuat aplikasi crash bila ditolak, serta integritas bukti laporan dijaga dengan watermark koordinat & waktu WIB permanen dan aturan *Row Level Security (RLS)* di Supabase.

---

## BAB V — KESIMPULAN & SARAN

### 5.1 Kesimpulan
1. Aplikasi **Civic Pulse** telah berhasil dirancang dan dibangun secara penuh mencakup seluruh 5 fitur wajib (foto ber-watermark koordinat & WIB, Scoped Storage Document Vault, geofencing area rawan bencana, peta interaktif berbasis Haversine & clustering, serta penapisan reaktif RxJS) beserta dukungan keamanan `SecureStore`, Supabase Realtime, dan ketahanan offline.
2. Penerapan arsitektur *Separation of Concerns* dengan Zustand UDF dan precision selectors menghasilkan kode yang modular, teruji (**16 suite / 80 test lulus**, `tsc` & `eslint` 0 error, `expo-doctor` 20/20), dan bebas kebocoran memori (*Zero Memory Leak*).
3. Optimasi performa UI (Reanimated UI thread, memoized `Chip` & `FlatList` tuning) serta optimasi peta (`React.memo` comparator jarak, `tracksViewChanges={false}`, clustering spasial + batas 50 titik) dirancang untuk menjaga kelancaran 60 FPS di perangkat mobile.

### 5.2 Saran Pengembangan Lanjutan
1. Menambahkan notifikasi push latar belakang (*background geofencing* dengan `expo-task-manager` & `expo-notifications`) agar peringatan zona bencana tetap aktif saat aplikasi diminimalkan.
2. Menambahkan dasbor web bagi instansi pemerintah daerah (BPBD / Dinas PU) untuk memverifikasi dan memperbarui status laporan (`diverifikasi` → `diproses` → `selesai`) secara langsung.
3. Mengaktifkan fitur kompresi foto adaptif dan batas ukuran file pada Document Vault untuk menghemat ruang penyimpanan perangkat pengguna.
