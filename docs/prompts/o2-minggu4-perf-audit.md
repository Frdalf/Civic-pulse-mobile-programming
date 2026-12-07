# Bukti Master Prompting Antigravity IDE — Orang 2 (Minggu 4 · P12–P13)

- **Peran:** Orang 2 — Lead Spatial, Hardware & Data
- **Fokus:** Optimasi Peta 60 FPS (16-Millisecond Mandate), Audit Cleanup (Zero Memory Leak), dan Refactor Kode
- **Tanggal:** 7 Desember 2026
- **Branch:** `feat/o2-perf-audit`

---

## 1. Master Prompt (Antigravity IDE)

```text
Baca PROJECT_CONTEXT.md secara menyeluruh. Saya berperan sebagai Orang 2
(Lead Spatial, Hardware & Data) dan mengerjakan progres Minggu 4 (Milestone P12–P13).

Aturan ketat:
1. Hanya ubah file milik Orang 2 (§4), docs/audit-checklist.md (bagian Check 3),
   dan docs/prompts/. Jangan ubah file milik Orang 1 atau menambah library di luar §2.
2. Pertahankan kontrak signature §5.3 dan kompatibilitas props ReportMarker
   yang dipakai di app/report/[id].tsx.

Tugas yang dikerjakan:
1. Optimasi Peta 60 FPS:
   - Pastikan ReportMarker & ZoneCircle di-memo dengan comparator kustom agar update GPS
     kecil yang tidak mengubah label jarak tidak memicu re-render marker.
   - Terapkan tracksViewChanges={false} langsung pada Marker tanpa timer per marker.
   - Implementasikan clustering spasial berbasis grid viewport dan batas jumlah marker
     maksimal (50 titik) via fungsi murni src/utils/mapCluster.ts + komponen ClusterMarker
     (tap cluster untuk zoom-in), beserta unit test-nya.
   - Pastikan overlay peta responsif saat rotasi layar (useWindowDimensions) dan memiliki
     target sentuh >= 44 px.
2. Audit Cleanup & Refactor (Zero Memory Leak):
   - Audit seluruh hook/komponen milik Orang 2: useLocationTracking, useGeofence,
     useReportFilter, useRealtimeReports, useNetworkStatus, usePermission, WatermarkBurner.
   - Perbaiki potensi race-condition subscription, Subject completion, timer tertunda,
     dan re-render berlebih.
   - Dokumentasikan hasil audit di bagian Check 3 pada docs/audit-checklist.md.
3. Verifikasi akhir: jalankan npx tsc --noEmit, npm test, dan npm run lint hingga 0 error.
```

---

## 2. Ringkasan Temuan Audit & Hasil Refactor

| Area | Temuan Sebelum Refactor | Perbaikan Setelah Refactor |
|---|---|---|
| `src/utils/mapCluster.ts` & `app/(tabs)/map.tsx` | Semua laporan dirender sekaligus di peta tanpa filter viewport, clustering, atau batas jumlah marker. | Ditambahkan `clusterReports()` (filter viewport + grid spatial clustering + cap maks. 50 titik) dan `ClusterMarker` yang di-memo; update region hanya di `onRegionChangeComplete`. |
| `src/components/map/ReportMarker.tsx` | Setiap marker membuat `setTimeout(150)` untuk flip `tracksViewChanges` dan ikut re-render tiap kali objek `userLocation` berubah. | Menggunakan `tracksViewChanges={false}` langsung + custom `React.memo` comparator berbasis label jarak terformat (0 re-render saat pergerakan GPS mikro). |
| `src/hooks/useLocationTracking.ts` | Pemanggilan `startTracking(nextTier)` saat kecepatan berubah berpotensi menimbulkan race-condition subscription ganda jika dua callback datang bersamaan. | Ditambahkan `activeRunIdRef` untuk membatalkan/melepas subscription basi (`sub.remove()`), ekstraksi `TIER_INTERVALS`, dan pengecekan izin cukup sekali saat mount. |
| `src/hooks/useGeofence.ts` | Memanggil `setActiveZones(insideIds)` di setiap update lokasi walau daftar zona aktif sama, dan belum membersihkan state/ref saat unmount. | Ditambahkan pembanding himpunan `areIdSetsEqual` sebelum update store + cleanup `previouslyInsideRef.current.clear()` dan `setActiveZones([])` saat unmount. |
| `src/hooks/useReportFilter.ts` | `Subject` & `BehaviorSubject` yang dibuat di `useState` belum di-`complete()` saat unmount. | Pembuatan stream dipindah ke lifecycle `useEffect` (StrictMode safe) dengan `subscription.unsubscribe()`, `query$.complete()`, `snapshot$.complete()`, dan `AbortController.abort()`. |
| `src/hooks/useRealtimeReports.ts` & `useNetworkStatus.ts` | Callback listener belum memiliki guard `active` pasca-unmount; `useNetworkStatus` menyimpan state lokal duplikat dengan `useNetworkStore`. | Ditambahkan guard `active = false` pada cleanup; `useNetworkStatus` membaca langsung dari `useNetworkStore` (single source of truth). |
| `src/components/WatermarkBurner.tsx` | `setTimeout(120)` layout settle tidak dibersihkan jika komponen unmount di tengah proses capture. | Ditambahkan `captureTimerRef` + `clearTimeout` dan `isMountedRef` pada cleanup `useEffect`. |

---

## 3. Verifikasi Kualitas

- `npx tsc --noEmit` — 0 error (TypeScript Strict).
- `npm test` — seluruh unit test lulus (termasuk `__tests__/utils/mapCluster.test.ts`).
- `npm run lint` — 0 error, 0 warning.
