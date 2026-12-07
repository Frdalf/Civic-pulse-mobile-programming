import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';

import type { Coordinate } from '@/types';

export type LocationPermissionStatus = 'granted' | 'denied' | 'undetermined';

export interface UseLocationTrackingResult {
  location: Coordinate | null;
  error: string | null;
  permission: LocationPermissionStatus;
}

type SpeedTier = 0 | 1 | 2;

interface AdaptiveIntervalConfig {
  distanceInterval: number; // meter
  timeInterval: number; // milidetik
}

/**
 * Konfigurasi interval adaptif berdasarkan kecepatan (m/s):
 * - Tier 0 (Diam / < 1.5 m/s ~ 5.4 km/h): perbarui tiap 5 meter
 * - Tier 1 (Berjalan / 1.5 – 8 m/s): perbarui tiap 20 meter
 * - Tier 2 (Berkendara / >= 8 m/s): perbarui tiap 50 meter
 */
const TIER_INTERVALS: Record<SpeedTier, AdaptiveIntervalConfig> = {
  0: { distanceInterval: 5, timeInterval: 5000 },
  1: { distanceInterval: 20, timeInterval: 3000 },
  2: { distanceInterval: 50, timeInterval: 2000 },
};

function getSpeedTier(speed: number | null): SpeedTier {
  if (speed !== null && speed >= 8) return 2;
  if (speed !== null && speed > 1.5) return 1;
  return 0;
}

/**
 * Hook pelacakan lokasi real-time dengan interval adaptif (Orang 2 — Minggu 1 & 4).
 *
 * Menggunakan `Location.watchPositionAsync` dengan proteksi race-condition (`runId`)
 * saat pergantian tier kecepatan dan pembersihan wajib (`remove()`) saat unmount
 * untuk menjamin zero memory leak.
 */
export function useLocationTracking(): UseLocationTrackingResult {
  const [location, setLocation] = useState<Coordinate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [permission, setPermission] = useState<LocationPermissionStatus>('undetermined');

  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const currentTierRef = useRef<SpeedTier>(0);
  const isMountedRef = useRef<boolean>(true);
  const activeRunIdRef = useRef<number>(0);
  const locationRef = useRef<Coordinate | null>(null);

  useEffect(() => {
    isMountedRef.current = true;

    const clearSubscription = () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
    };

    async function subscribeWithTier(tier: SpeedTier) {
      const runId = ++activeRunIdRef.current;
      clearSubscription();
      currentTierRef.current = tier;

      const interval = TIER_INTERVALS[tier];
      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: interval.distanceInterval,
          timeInterval: interval.timeInterval,
        },
        (loc) => {
          if (!isMountedRef.current || runId !== activeRunIdRef.current) return;

          const nextCoord: Coordinate = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          };
          locationRef.current = nextCoord;
          setLocation(nextCoord);

          // Evaluasi perubahan kecepatan untuk penyesuaian interval adaptif
          const nextTier = getSpeedTier(loc.coords.speed);
          if (nextTier !== currentTierRef.current) {
            void subscribeWithTier(nextTier).catch((err) => {
              if (!isMountedRef.current) return;
              const msg = err instanceof Error ? err.message : 'Gagal memperbarui pelacakan lokasi.';
              setError(msg);
            });
          }
        },
      );

      // Pastikan subscription yang selesai setelah unmount atau sudah tergantikan langsung dilepas
      if (!isMountedRef.current || runId !== activeRunIdRef.current) {
        sub.remove();
        return;
      }

      clearSubscription();
      subscriptionRef.current = sub;
    }

    async function initTracking() {
      try {
        const { status: currentStatus } = await Location.getForegroundPermissionsAsync();
        let finalStatus = currentStatus;

        if (finalStatus !== Location.PermissionStatus.GRANTED) {
          const { status: requestedStatus } = await Location.requestForegroundPermissionsAsync();
          finalStatus = requestedStatus;
        }

        if (!isMountedRef.current) return;

        if (finalStatus !== Location.PermissionStatus.GRANTED) {
          setPermission('denied');
          setError('Izin lokasi ditolak. Aktifkan izin lokasi untuk melihat jarak ke laporan.');
          return;
        }

        setPermission('granted');
        setError(null);

        // Ambil lokasi awal sekali secara cepat
        try {
          const lastKnown = await Location.getLastKnownPositionAsync();
          if (lastKnown && isMountedRef.current && !locationRef.current) {
            const initialCoord: Coordinate = {
              latitude: lastKnown.coords.latitude,
              longitude: lastKnown.coords.longitude,
            };
            locationRef.current = initialCoord;
            setLocation(initialCoord);
          }
        } catch {
          // Abaikan error lastKnown fallback
        }

        if (!isMountedRef.current) return;
        await subscribeWithTier(0);
      } catch (err) {
        if (!isMountedRef.current) return;
        const msg = err instanceof Error ? err.message : 'Gagal melacak lokasi perangkat.';
        setError(msg);
      }
    }

    void initTracking();

    return () => {
      isMountedRef.current = false;
      activeRunIdRef.current += 1;
      clearSubscription();
    };
  }, []);

  return { location, error, permission };
}
