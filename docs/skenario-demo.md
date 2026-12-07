# Skenario Demo & Panduan Tanya Jawab — Civic Pulse (Minggu 5)

Dokumen ini menjadi panduan eksekusi demo langsung di hadapan dosen serta ringkasan
materi tanya jawab agar **kedua anggota tim (Orang 1 & Orang 2) menguasai seluruh fitur**
sesuai rubrik penilaian di `PROJECT_CONTEXT.md` §7.

---

## 1. Persiapan Sebelum Demo (5 Menit Sebelum Presentasi)

- [ ] **2 HP fisik Android** terpasang APK hasil EAS Build (profile `preview`) yang terhubung ke proyek Supabase yang sama.
- [ ] **2 akun login berbeda:** HP 1 login sebagai akun Orang 1, HP 2 login sebagai akun Orang 2 (keduanya sudah diuji *auto-login*).
- [ ] **Izin lokasi & kamera:** pastikan GPS aktif pada kedua HP; siapkan aplikasi/opsi *Mock Location* (Developer Options) pada HP 2 untuk simulasi masuk zona rawan bencana saat berada di dalam ruangan.
- [ ] **Data awal:** 5 zona rawan Malang aktif di tabel `disaster_zones` (`docs/supabase-seed-zones.sql`), serta minimal 3–5 laporan awal di tabel `reports` agar peta & filter langsung hidup.
- [ ] **Berkas contoh Vault:** siapkan 1 file gambar/PDF contoh (mis. surat keterangan warga / foto KTP dummy) di penyimpanan HP untuk demo tab **Vault**.
- [ ] **Koneksi internet:** gunakan tethering stabil sebagai cadangan Wi-Fi kampus.

---

## 2. Alur Demo End-to-End (Target Durasi: 8–10 Menit)

Urutan utama sesuai spesifikasi: **Lapor (foto watermark) → muncul real-time di HP lain → masuk zona (geofence) → filter RxJS → Document Vault → Offline Queue & UI Polish**.

| Babak | Durasi | Perangkat & Aksi | Poin Teknis yang Dijelaskan |
|---|---|---|---|
| **1. Auth & Keamanan** | 1 mnt | **HP 1:** Buka aplikasi yang sudah login (tunjukkan *auto-login* tanpa masuk layar login), lalu tunjukkan tab **Profil** (email + status NIK tersimpan). | Token sesi & NIK dienkripsi via `expo-secure-store` (bukan `AsyncStorage`); `useAuthStore.hydrate()` + `Stack.Protected` (*auth gate*) di `app/_layout.tsx`; RLS Supabase membatasi `INSERT` hanya `user_id = auth.uid()`. |
| **2. Lapor + Foto Ber-Watermark** | 2 mnt | **HP 1:** Masuk tab **Lapor** → pilih kategori (mis. *Jalan Rusak*) → isi deskripsi → ketuk **Ambil Foto** → potret objek di ruangan → ketuk **Kirim Laporan**. | Izin kamera diminta **Just-In-Time** (`usePermission`); foto dicetak watermark koordinat (6 desimal) & waktu **WIB** langsung ke pixel JPEG via `react-native-view-shot` (`WatermarkBurner`) sebelum diunggah ke bucket `report-photos`. |
| **3. Supabase Realtime (Lintas 2 HP)** | 1 mnt | **HP 2 (diarahkan ke dosen):** Sudah membuka tab **Laporan** / **Peta** sebelum HP 1 menekan Kirim. Tunjukkan laporan baru dari HP 1 **muncul otomatis tanpa refresh**. Ketuk laporan → buka **Detail Laporan** & perbesar foto untuk menunjukkan watermark tercetak. | `useRealtimeReports` berlangganan kanal `postgres_changes` (`INSERT`/`UPDATE`) di tabel `reports` → memanggil `useReportStore.upsertReport()` secara immutable; dibersihkan dengan `removeChannel()` saat unmount. |
| **4. Peta, Haversine, Clustering & Geofencing** | 2 mnt | **HP 2:** Buka tab **Peta** → *zoom out* hingga marker bergabung menjadi **badge cluster hijau berangka** → ketuk cluster agar *zoom-in* otomatis → ketuk marker untuk melihat **jarak Haversine** di callout → aktifkan lokasi di salah satu zona rawan (mis. Suhat `-7.9431, 112.6180`) → tunjukkan dialog peringatan & banner merah. | Pelacakan adaptif `watchPositionAsync` (diam 5 m, jalan 20 m, kendaraan 50 m); jarak `haversineKm`; optimasi 60 FPS (`React.memo` comparator jarak, `tracksViewChanges={false}`, clustering + batas 50 titik); geofencing `isInsideZone` memberi peringatan **1× per masuk**. |
| **5. Filter Reaktif RxJS** | 1 mnt | **HP 1:** Buka tab **Laporan** → ketik kata kunci cepat di kotak pencarian → kombinasikan dengan chip kategori & status → ketuk **Reset filter**. | Pipeline RxJS di `useReportFilter`: `Subject<string>` → `debounceTime(300)` → `distinctUntilChanged()` → `switchMap(remoteSearch Supabase + AbortController.abort())` → `combineLatest` dengan filter kategori/status/jarak; cleanup `unsubscribe()` + `complete()`. |
| **6. Scoped Storage Document Vault** | 1 mnt | **HP 1:** Buka tab **Vault** → ketuk **Tambah Dokumen** → pilih 1 berkas → ketuk dokumen untuk **pratinjau native** → hapus dokumen. | Berkas disalin ke direktori privat aplikasi `Paths.document/vault/` (`expo-file-system` Scoped Storage), tidak terekspos ke galeri/aplikasi lain; metadata dikelola `useVaultStore`. |
| **7. Offline Queue & UI Polish** | 1,5 mnt | **HP 2:** Nyalakan **Mode Pesawat** → tunjukkan banner **Offline** → kirim 1 laporan (masuk antrean `pendingSync`) → matikan Mode Pesawat → tunjukkan laporan otomatis tersinkronisasi. Putar layar ke **landscape** untuk menunjukkan layout responsif 2 kolom & animasi Reanimated. | `useNetworkStatus` (`NetInfo`) + `offlineQueue` menyimpan laporan & salinan foto di `documentDirectory`, otomatis `flush()` saat online; animasi Reanimated di UI thread; `useResponsiveLayout` adaptif rotasi. |

---

## 3. Bank Pertanyaan & Jawaban Dosen (Wajib Dikuasai Kedua Anggota)

### A. Arsitektur & Zustand UDF (Bobot 20%)
1. **Bagaimana penerapan Unidirectional Data Flow (UDF) dan Separation of Concerns di aplikasi ini?**
   - Layar di `app/` hanya merender UI dan memanggil custom hook (`src/hooks/`). Tidak ada `fetch`, query Supabase, atau subscription langsung di komponen screen.
   - Semua perubahan state global melewati action di store Zustand (`src/store/`) secara **immutable** (spread/map/filter, tanpa `push` atau mutasi langsung — diverifikasi lewat `__tests__/store/immutability.test.ts`).
   - Komponen selalu memakai **precision selector** (`useReportStore((s) => s.reports)`) atau `useShallow` untuk multi-field agar tidak memicu re-render global.
2. **Kenapa tidak memakai Redux atau Context untuk state global?**
   - Sesuai spesifikasi arsitektur, Zustand lebih ringan, bebas boilerplate, mendukung precision selector bawaan, dan mencegah *cascading re-render* yang sering terjadi pada React Context.

### B. Hardware, Scoped Storage, Security & LBS (Bobot 25%)
3. **Bagaimana keamanan data sensitif (token & NIK) dijaga?**
   - Token akses/refresh Supabase dan NIK disimpan terenkripsi menggunakan `expo-secure-store` (`src/services/secureStorage.ts`), **bukan** `AsyncStorage`. Opsi `persistSession: false` dipasang di `supabase.ts` agar Supabase JS tidak menulis token ke storage tak terenkripsi.
   - Tidak ada kredensial atau API key hardcoded di repo (memakai `.env` dan `app.config.ts` / EAS env).
4. **Bagaimana cara menghemat baterai pada pelacakan lokasi (`useLocationTracking`)?**
   - Menggunakan `Location.watchPositionAsync` dengan **`distanceInterval` adaptif** berdasarkan `coords.speed`: diam (< 1,5 m/s) tiap **5 m**, berjalan (1,5–8 m/s) tiap **20 m**, dan berkendara (≥ 8 m/s) tiap **50 m**, dilengkapi proteksi race-condition `activeRunIdRef` saat berganti tier.
5. **Bagaimana watermark dicetak ke foto dan bagaimana format waktunya?**
   - Foto diambil lewat `capturePhoto()` lalu dirender bersama overlay teks koordinat (6 desimal) dan waktu **WIB (Asia/Jakarta, UTC+7)** oleh komponen off-screen `WatermarkBurner` (`react-native-view-shot`), yang membakar teks permanen menjadi file JPEG baru sebelum diunggah. Jika gagal/timeout, error ditampilkan eksplisit (foto tanpa watermark tidak boleh lolos diam-diam).
6. **Apa maksud Scoped Storage pada Document Vault?**
   - Dokumen disimpan pada direktori privat internal aplikasi (`new Directory(Paths.document, 'vault')` via `expo-file-system`), sehingga terisolasi dari aplikasi lain dan tidak memerlukan izin penyimpanan eksternal penuh.
7. **Bagaimana cara mencegah notifikasi geofence berulang (spam)?**
   - `useGeofence` menyimpan himpunan ID zona sebelumnya pada `previouslyInsideRef`. Peringatan hanya dipicu jika suatu zona ada di daftar zona saat ini tetapi **belum ada** di `previouslyInsideRef`.

### C. Performa 60 FPS & Zero Memory Leak (Bobot 20%)
8. **Apa saja langkah konkret untuk memenuhi 16-Millisecond Mandate (60 FPS)?**
   - **Daftar laporan & UI:** `React.memo` pada `Chip` & `ReportListItem` dengan handler stabil (tanpa inline arrow function), `useMemo` pada `ListEmptyComponent` & format tanggal, tuning `FlatList` (`initialNumToRender`, `maxToRenderPerBatch`, `windowSize`, `removeClippedSubviews`), dan animasi `react-native-reanimated` berjalan di UI thread.
   - **Peta:** `ReportMarker`, `ClusterMarker`, dan `ZoneCircle` memakai `React.memo` dengan comparator kustom (pergerakan GPS mikro yang tidak mengubah teks jarak tidak me-render ulang marker), `tracksViewChanges={false}` tanpa timer, clustering spasial viewport + batas maksimal **50 titik**, dan update region hanya di `onRegionChangeComplete`.
9. **Bagaimana menjamin Zero Memory Leak?**
   - Setiap subscription punya cleanup eksplisit di `useEffect` (terdokumentasi di `docs/audit-checklist.md` Check 3): `locationSub.remove()`, `rxSub.unsubscribe()` + `Subject.complete()` + `AbortController.abort()`, `supabase.removeChannel(ch)`, `NetInfo` `unsubscribe()`, `cancelAnimation()` Reanimated, serta `clearTimeout` & `unregister()` di `WatermarkBurner`.

### D. Vibe Coding, Testing & AIK (Bobot 25%)
10. **Bagaimana proses *vibe coding* dengan Antigravity IDE dikontrol agar kode tetap rapi?**
    - Menggunakan `PROJECT_CONTEXT.md` sebagai *single source of truth* (kontrak tipe, signature hook, kepemilikan file). Seluruh bukti master prompt dan koreksi manusia disimpan di `docs/prompts/o1-minggu4-ui-audit.md` dan `docs/prompts/o2-minggu4-perf-audit.md`.
11. **Pengujian apa saja yang sudah dibuat?**
    - 16 test suite (80 test lulus via Jest + `@testing-library/react-native`): unit test fungsi murni (`haversineKm`, `isInsideZone`, `watermark`, `mapCluster`, `network`, kontras warna WCAG AA), unit test store & immutabilitas Zustand, serta integration test UI (form lapor, list + filter debounce 300 ms, dan vault).
12. **Bagaimana kaitan nilai AIK (Ikhlas, Itqan, Amanah) pada Civic Pulse?**
    - **Ikhlas:** Membangun aplikasi pelaporan warga & peringatan bencana demi kemaslahatan kota berkelanjutan (SDG 11).
    - **Itqan (profesional & teliti):** Menerapkan TypeScript strict, 60 FPS mandate, zero memory leak audit, dan 80 automated tests.
    - **Amanah (menjaga kepercayaan data):** Enkripsi token & NIK di `SecureStore`, Scoped Storage privat, izin runtime Just-In-Time, dan RLS Supabase.

---

## 4. Rencana Cadangan (Backup Plan Saat Demo)

- **Jika GPS di dalam ruangan lambat mengunci:** Gunakan posisi *Mock Location* Android pada koordinat Kota Malang (mis. Alun-Alun `-7.9826, 112.6308` untuk laporan normal, lalu pindah ke Suhat `-7.9431, 112.6180` untuk memicu geofence).
- **Jika Wi-Fi ruang sidang bermasalah:** Langsung alihkan ke tethering hotspot HP cadangan, atau jadikan momen tersebut untuk mendemonstrasikan **Skenario Offline Queue** terlebih dahulu sebelum kembali online.
- **Jika perlu menunjukkan hasil testing & kesehatan proyek di laptop:** Siapkan terminal yang siap menjalankan `npm test` (80/80 lulus) dan `npx expo-doctor` (20/20 lulus).
