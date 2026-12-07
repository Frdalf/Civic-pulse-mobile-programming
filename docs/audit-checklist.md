# Architect's Audit Protocol — Civic Pulse

Diisi pada Minggu 4. Check 1 & 2: Orang 1. Check 3: Orang 2 (+ baris file Orang 1).
Kolom **Bukti** berisi hash commit; "Fase 4" = commit `fix(audit)` Minggu 4 Orang 1.

## Check 1 — Explicit Error Handling & Permissions

Metode: menelusuri **setiap `await`** di file milik Orang 1. Aturan proyek: service melempar
`Error` berbahasa Indonesia; hook/layar menangkapnya dan menampilkannya ke user (bukan hanya
`console.log`). Izin diminta Just-In-Time dan penolakannya dijelaskan.

| File | Temuan | Perbaikan | Status | Bukti |
|---|---|---|---|---|
| `src/services/auth.ts` — `restoreSession` | Token **dihapus untuk error apa pun**, termasuk offline → user offline saat membuka app dipaksa login ulang | Token hanya dihapus bila sesi ditolak server; error jaringan dilempar sebagai pesan offline dan token dipertahankan | ✅ | `fix(audit)` Fase 4 |
| `src/services/auth.ts` — `persist` / `signUp` | Error secure-store mentah (bahasa Inggris); kegagalan simpan NIK setelah akun terbuat dilaporkan sebagai "gagal mendaftar"; gagal simpan email (opsional) menggagalkan login | Pesan Indonesia "Gagal menyimpan sesi secara aman"; NIK: "Akun berhasil dibuat, tetapi NIK gagal disimpan"; email terakhir non-kritis (`rememberEmail`, hanya `console.warn`) | ✅ | `fix(audit)` Fase 4 |
| `src/services/auth.ts` — `signIn`/`signUp`/`signOut` | Error Supabase diterjemahkan (`translate`); `signOut` membersihkan data lokal di `finally` walau server gagal | — | ✅ | `24fea9c` |
| `src/services/reports.ts` | Error Supabase diteruskan mentah: "Gagal memuat laporan: TypeError: Network request failed"; gagal membaca file foto lokal → error SDK bahasa Inggris | `toServiceError()` ([`errors.ts`](../src/services/errors.ts)): error jaringan → "Tidak ada koneksi internet…", tetap dikenali `isNetworkError` (antrean offline); baca foto dibungkus `try/catch` | ✅ | `fix(audit)` Fase 4 |
| `src/services/zones.ts` | Sama seperti `reports.ts` | `toServiceError()` | ✅ | `fix(audit)` Fase 4 |
| `src/services/supabase.ts` | Tidak ada `await`; `getSupabase()` melempar pesan Indonesia bila `.env` kosong; mapper memakai fallback nilai enum tak dikenal | — | ✅ | `5d2956a` |
| `src/services/secureStorage.ts` | Fungsi tipis; error dilempar ke pemanggil (`auth.ts`) yang kini menerjemahkannya | — (ditangani di `auth.ts`) | ✅ | `fix(audit)` Fase 4 |
| `src/store/useAuthStore.ts` — `hydrate` | Tidak pernah reject (benar), tetapi alasan gagal **dibuang** → user tidak tahu kenapa harus login lagi | Field baru `hydrateError`; layar Login menampilkan pemberitahuan + tombol **Coba pulihkan sesi** | ✅ | `fix(audit)` Fase 4 |
| `src/store/useReportStore.ts` / `useZoneStore.ts` — `loadReports`/`loadZones` | `try/catch`, error disimpan di store, tidak pernah reject; zona punya data cadangan lokal | — | ✅ | `e150bc3`, `a53512c` |
| `src/hooks/useCreateReport.ts` — izin kamera | `capturePhoto()` mengembalikan `null` untuk **batal maupun izin ditolak** → tombol foto "tidak berbuat apa-apa" saat izin ditolak | Izin JIT lewat `usePermission('camera').request()` sebelum membuka kamera; penolakan menampilkan pesan + tombol **Buka Pengaturan Kamera** | ✅ | `fix(audit)` Fase 4 |
| `src/hooks/useCreateReport.ts` — izin lokasi | Penolakan hanya tampil sebagai teks | Tombol **Buka Pengaturan Lokasi** saat `permission === 'denied'` | ✅ | `fix(audit)` Fase 4 |
| `src/hooks/useCreateReport.ts` — `submit` | Validasi (kategori, deskripsi ≥ 10, lokasi, login); hanya error jaringan yang diantrekan offline; error lain ditampilkan | — | ✅ | `a53512c` |
| `src/hooks/useCreateReport.ts` — `takePhoto` | Watermark gagal/timeout melempar error → ditampilkan "ambil ulang foto" | — | ✅ | `a53512c` |
| `src/hooks/useVault.ts` | Semua `await` (list, pick, save, remove, preview) dalam `try/catch`; error muat dipisah (`loadError` + `reload`) dari error aksi | — | ✅ | `2b73d6b` |
| `app/(auth)/login.tsx`, `register.tsx` | `try/catch` di submit; validasi input (NIK 16 digit, password ≥ 6) | + pemberitahuan sesi gagal dipulihkan | ✅ | `fix(audit)` Fase 4 |
| `app/(tabs)/profile.tsx` | `logout` dalam `try/catch`; sesi lokal tetap dihapus walau server gagal | — | ✅ | `24fea9c` |
| `app/(tabs)/create.tsx`, `vault.tsx`, `reports.tsx`, `report/[id].tsx` | Hanya memanggil hook/store yang tidak pernah reject; hasil ditampilkan via `ErrorText`/`StateView`/`Alert` | — | ✅ | `2b73d6b` |
| `app/(tabs)/_layout.tsx` | `offlineQueue.load()/flush()` gagal hanya `console.warn` | **Risiko diterima**: proses latar; laporan tetap tersimpan di antrean dan dicoba lagi saat online | ⚠️ | — |
| `app/_layout.tsx` | Error render tak tertangkap | `ErrorBoundary` root → `CrashScreen` + **Muat ulang** | ✅ | `aae669d` |

## Check 2 — Graceful Fallbacks & Skeleton UI

| Layar | Loading | Empty | Error | Offline | Status | Bukti |
|---|---|---|---|---|---|---|
| Laporan `app/(tabs)/reports.tsx` | 6× `ReportListItemSkeleton` saat belum ada data; pull-to-refresh saat ada data | "Belum ada laporan" + **Buat laporan pertama**; hasil filter kosong + **Reset filter** | Tanpa data: `StateView` + **Coba lagi**; dengan data: `ErrorText`, data lama tetap tampil | `OfflineBanner`; data cache & laporan antrean (`pendingSync`) tetap tampil | ✅ | `2b73d6b`, `docs/screenshots/reports-*.png` |
| Detail `app/report/[id].tsx` | `ReportDetailSkeleton` | "Laporan tidak ditemukan" + **Kembali ke daftar** | `StateView` + **Coba lagi** | Laporan offline diberi label "Menunggu dikirim (offline)" | ✅ | `2b73d6b`, `docs/screenshots/detail-*.png` |
| Lapor `app/(tabs)/create.tsx` | Tombol `loading` saat ambil foto / kirim; teks "Mencari lokasi…" | — (form) | `ErrorText` untuk validasi, upload, watermark, izin; tombol **Buka Pengaturan** | Laporan disimpan ke antrean, Alert "Disimpan offline" | ✅ | `a53512c`, Fase 4 |
| Vault `app/(tabs)/vault.tsx` | 4× `VaultListItemSkeleton` | "Vault masih kosong" + **Tambah dokumen pertama** | Muat: `StateView` + **Coba lagi**; aksi: `ErrorText` | Tidak butuh jaringan (penyimpanan lokal) | ✅ | `2b73d6b`, `docs/screenshots/vault-*.png` |
| Profil `app/(tabs)/profile.tsx` | Tombol Keluar `loading` | — | `ErrorText` bila signOut server gagal (sesi lokal tetap dihapus) | Logout tetap berhasil secara lokal | ✅ | `24fea9c` |
| Auth `app/(auth)/*` | Tombol `loading` | — | `ErrorText` (pesan Supabase diterjemahkan); pemberitahuan sesi gagal dipulihkan + **Coba pulihkan sesi** | Pesan "Tidak ada koneksi internet" | ✅ | Fase 4 |
| Root `app/_layout.tsx` | Splash `ActivityIndicator` saat memulihkan sesi (≈ <1 dtk) | — | `ErrorBoundary` → `CrashScreen` + **Muat ulang** | Hydrate offline tidak menghapus token | ✅ | `aae669d`, Fase 4 |
| Tab layout `app/(tabs)/_layout.tsx` | — | — | — | `OfflineBanner` global (inset atas di-override agar tidak dobel) | ✅ | `e150bc3`, `a53512c` |

## Check 3 — Unsubscribe & Cleanup (Zero Memory Leak)
| File | Subscription | Cleanup | Status |
|---|---|---|---|
| `src/hooks/useLocationTracking.ts` | `Location.watchPositionAsync` (adaptive tier 5m/20m/50m) | `subscriptionRef.current.remove()`, `isMountedRef.current = false`, dan proteksi `activeRunIdRef` untuk mencegah race-condition subscription ganda saat pindah tier kecepatan | ✅ Lulus |
| `src/hooks/useGeofence.ts` | Pemantauan zona aktif (`useZoneStore.setActiveZones` + `previouslyInsideRef`) | Guard perubahan himpunan ID (`areIdSetsEqual`) agar tidak memicu update store berlebih, serta `previouslyInsideRef.current.clear()` + `setActiveZones([])` saat unmount | ✅ Lulus |
| `src/hooks/useReportFilter.ts` | RxJS `combineLatest([snapshot$, match$])`, `Subject`/`BehaviorSubject`, dan `AbortController` di `switchMap` | `subscription.unsubscribe()`, `query$.complete()`, `snapshot$.complete()`, serta `controller.abort()` otomatis saat query baru masuk atau komponen unmount (React StrictMode safe) | ✅ Lulus |
| `src/hooks/useRealtimeReports.ts` | Supabase Realtime channel `public:reports` (`INSERT` & `UPDATE`) | `active = false` guard di callback dan `void supabase.removeChannel(channel)` saat unmount | ✅ Lulus |
| `src/hooks/useNetworkStatus.ts` | `NetInfo.addEventListener` | `active = false` guard di callback dan `unsubscribe()` saat unmount; memakai `useNetworkStore` langsung tanpa state lokal ganda | ✅ Lulus |
| `src/hooks/usePermission.ts` | Pemeriksaan izin async (`getCameraPermissionsAsync`, `getForegroundPermissionsAsync`, `getMediaLibraryPermissionsAsync`) | Flag `isMounted = false` pada cleanup `useEffect` agar tidak memanggil `setState` setelah unmount | ✅ Lulus |
| `src/components/WatermarkBurner.tsx` | Registrasi singleton `registerWatermarkHandler` & `setTimeout` layout settle | Memanggil `unregister()`, `clearTimeout(captureTimerRef.current)`, dan `isMountedRef.current = false` saat unmount | ✅ Lulus |
| `src/components/map/ReportMarker.tsx` | Sebelumnya menggunakan `setTimeout(150)` per marker untuk flip `tracksViewChanges` | Timer dihapus seluruhnya; diganti `tracksViewChanges={false}` langsung + `React.memo` dengan comparator jarak terformat | ✅ Lulus |
| `app/_layout.tsx` (Orang 1) | `supabase.auth.onAuthStateChange` (simpan token saat `TOKEN_REFRESHED`) | `subscribeTokenRefresh()` mengembalikan `unsubscribe` yang dipakai sebagai cleanup `useEffect` | ✅ Lulus |
| `src/components/ui/Skeleton.tsx` (Orang 1) | Animasi tak berujung `withRepeat(..., -1)` | `cancelAnimation(opacity)` saat unmount; tidak berjalan bila "kurangi gerakan" aktif | ✅ Lulus |
| `src/hooks/useVault.ts` (Orang 1) | Promise `fileVault.list()` yang bisa selesai setelah unmount | `mountedRef` mencegah `setState` setelah unmount | ✅ Lulus |
| `src/components/ui/Button.tsx`, `Chip.tsx` (Orang 1) | Animasi `withTiming` sekali jalan | Tidak ada subscription; shared value dibersihkan reanimated saat unmount | ✅ Lulus |

## Ringkasan

| | Jumlah |
|---|---|
| Baris diperiksa (Check 1 + 2 + baris Orang 1 di Check 3) | 19 + 8 + 4 = **31** |
| Temuan yang perlu perbaikan (Check 1) | **8** — sesi offline terhapus, error secure-store mentah, NIK/email, error service bahasa Inggris (`reports`, `zones`), alasan hydrate dibuang, izin kamera senyap, izin lokasi tanpa jalan keluar |
| Diperbaiki | **8** (commit `fix(audit)` Fase 4) |
| Risiko diterima | **1** — kegagalan latar `offlineQueue.load/flush` hanya di-log; data tidak hilang dan dicoba ulang saat online |

**Sisa risiko**
- Belum diuji di HP fisik: perilaku `setSession` saat offline bergantung versi `supabase-js`; perlu diverifikasi manual (mode pesawat → buka app → harus tampil pemberitahuan, lalu online → **Coba pulihkan sesi**).
- `getItemLayout` tidak dipakai (tinggi item tidak tetap) — lihat `docs/profiling.md`.
- Screenshot bukti Check 2 (`docs/screenshots/`) diambil manual.
