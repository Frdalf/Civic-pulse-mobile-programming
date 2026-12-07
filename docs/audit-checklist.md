# Architect's Audit Protocol — Civic Pulse

Diisi pada Minggu 4. Setiap baris: file, temuan, status, bukti (screenshot/commit).

## Check 1 — Explicit Error Handling & Permissions
| File | Temuan | Status | Bukti |
|---|---|---|---|

## Check 2 — Graceful Fallbacks & Skeleton UI
| File | Temuan | Status | Bukti |
|---|---|---|---|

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
