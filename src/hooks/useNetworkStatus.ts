import { useEffect, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';

import { offlineQueue } from '@/services/offlineQueue';
import { useNetworkStore } from '@/store';

/**
 * Hook pemantauan status koneksi internet reaktif (Orang 2 — Minggu 3 & 4).
 * Mengintegrasikan NetInfo dengan `useNetworkStore` (single source of truth) dan otomatis
 * memicu sinkronisasi antrean offline (`flush`) ketika koneksi kembali online.
 *
 * Cleanup: menghapus listener NetInfo saat unmount (Zero Memory Leak).
 */
export function useNetworkStatus(): boolean {
  const isOnline = useNetworkStore((s) => s.isOnline);
  const setOnline = useNetworkStore((s) => s.setOnline);
  const wasOfflineRef = useRef<boolean>(!isOnline);

  useEffect(() => {
    let active = true;

    const unsubscribe = NetInfo.addEventListener((state) => {
      if (!active) return;

      const online = Boolean(
        state.isConnected && (state.isInternetReachable === null || state.isInternetReachable),
      );

      setOnline(online);

      // Jika sebelumnya offline dan sekarang online kembali, lakukan sinkronisasi antrean
      if (wasOfflineRef.current && online) {
        offlineQueue.flush().catch((err) => {
          console.warn('[useNetworkStatus] Gagal auto-flush offlineQueue:', err);
        });
      }

      wasOfflineRef.current = !online;
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [setOnline]);

  return isOnline;
}
