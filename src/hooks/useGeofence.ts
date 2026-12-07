import { useEffect, useMemo, useRef } from 'react';
import { Alert } from 'react-native';

import { useZoneStore } from '@/store';
import type { Coordinate, DisasterZone } from '@/types';
import { isInsideZone } from '@/utils/geofence';

export interface UseGeofenceResult {
  insideZones: DisasterZone[];
}

function areIdSetsEqual(prev: Set<string>, next: Set<string>): boolean {
  if (prev.size !== next.size) return false;
  for (const id of next) {
    if (!prev.has(id)) return false;
  }
  return true;
}

/**
 * Hook pemantauan geofencing zona rawan bencana (Orang 2 — Minggu 3 & 4).
 * Mengidentifikasi zona yang dimasuki pengguna secara real-time dan
 * menampilkan peringatan notifikasi lokal sekali per masuk (bukan berulang).
 *
 * Optimasi & Cleanup:
 * - Hanya memanggil `setActiveZones` saat himpunan zona aktif benar-benar berubah.
 * - Membersihkan ref & mereset `activeZoneIds` saat unmount.
 *
 * Sesuai kontrak §5.3:
 * `useGeofence(zones: DisasterZone[], location: Coordinate | null): { insideZones: DisasterZone[] }`
 */
export function useGeofence(
  zones: DisasterZone[],
  location: Coordinate | null,
): UseGeofenceResult {
  const previouslyInsideRef = useRef<Set<string>>(new Set());
  const setActiveZones = useZoneStore((s) => s.setActiveZones);

  // Hitung zona aktif secara deklaratif dengan useMemo (mencegah cascading re-render)
  const insideZones = useMemo(() => {
    if (!location || zones.length === 0) return [];
    return zones.filter((z) => isInsideZone(location, z));
  }, [location, zones]);

  useEffect(() => {
    const insideIds = insideZones.map((z) => z.id);
    const insideIdSet = new Set(insideIds);

    // Picu peringatan notifikasi lokal hanya untuk zona yang baru saja dimasuki
    insideZones.forEach((zone) => {
      if (!previouslyInsideRef.current.has(zone.id)) {
        Alert.alert(
          '⚠️ Peringatan Zona Rawan Bencana',
          `Anda telah memasuki ${zone.name} (${zone.type.toUpperCase()}). Tingkat risiko: ${zone.riskLevel.toUpperCase()}. Harap berhati-hati dan waspada!`,
        );
      }
    });

    if (!areIdSetsEqual(previouslyInsideRef.current, insideIdSet)) {
      previouslyInsideRef.current = insideIdSet;
      setActiveZones(insideIds);
    }
  }, [insideZones, setActiveZones]);

  useEffect(() => {
    const insideSetRef = previouslyInsideRef;
    return () => {
      insideSetRef.current.clear();
      setActiveZones([]);
    };
  }, [setActiveZones]);

  return { insideZones };
}
