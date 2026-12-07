import { useEffect } from 'react';

import {
  getSupabase,
  isSupabaseConfigured,
  toReport,
  type DbReportRow,
} from '@/services/supabase';
import { useReportStore } from '@/store';

/**
 * Hook integrasi data real-time laporan via Supabase Realtime (Orang 2 — Minggu 3 & 4).
 *
 * Menyimak kanal PostgreSQL changes (`reports`) untuk event INSERT dan UPDATE,
 * lalu memperbarui store Zustand secara UDF (`upsertReport`).
 * Memanggil `removeChannel` saat unmount dan menjaga callback dengan flag `active`
 * untuk mencegah kebocoran memori / update setelah unmount.
 */
export function useRealtimeReports(): void {
  const upsertReport = useReportStore((s) => s.upsertReport);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;
    const supabase = getSupabase();
    const channel = supabase
      .channel('public:reports')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'reports' },
        (payload) => {
          if (active && payload.new) {
            upsertReport(toReport(payload.new as DbReportRow));
          }
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'reports' },
        (payload) => {
          if (active && payload.new) {
            upsertReport(toReport(payload.new as DbReportRow));
          }
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [upsertReport]);
}
