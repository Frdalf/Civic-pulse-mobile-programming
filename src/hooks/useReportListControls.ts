// Milik Orang 1 — state kontrol UI layar Laporan (search, chip, refresh, reset).
// Penapisan data sendiri dilakukan useReportFilter (Orang 2).
import { useCallback, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useReportStore } from '@/store';
import { REPORT_CATEGORIES } from '@/constants/categories';
import type { ReportCategory, ReportStatus } from '@/types';

const STATUSES: readonly (ReportStatus | 'semua')[] = [
  'semua',
  'baru',
  'diverifikasi',
  'diproses',
  'selesai',
];

const isCategory = (v: string): v is ReportCategory =>
  (REPORT_CATEGORIES as readonly string[]).includes(v);
const isStatus = (v: string): v is ReportStatus | 'semua' =>
  (STATUSES as readonly string[]).includes(v);

export function useReportListControls(setQuery: (q: string) => void) {
  const { filter, setFilter, resetFilter, isLoading, error, loadReports, totalCount } =
    useReportStore(
      useShallow((s) => ({
        filter: s.filter,
        setFilter: s.setFilter,
        resetFilter: s.resetFilter,
        isLoading: s.isLoading,
        error: s.error,
        loadReports: s.loadReports,
        totalCount: s.reports.length,
      })),
    );
  const [searchText, setSearchText] = useState(filter.query);

  const onSearch = useCallback(
    (text: string) => {
      setSearchText(text); // input tetap responsif
      setQuery(text); // useReportFilter yang men-debounce
    },
    [setQuery],
  );

  // Handler STABIL untuk semua chip (dependensi hanya setFilter yang tetap):
  // kategori aktif dibaca dari store saat ditekan, bukan dari closure render.
  // Dengan begitu Chip (React.memo) tidak ikut render ulang setiap ketikan di search.
  const toggleCategory = useCallback(
    (value: string) => {
      if (!isCategory(value)) return;
      const current = useReportStore.getState().filter.categories;
      setFilter({
        categories: current.includes(value)
          ? current.filter((c) => c !== value)
          : [...current, value],
      });
    },
    [setFilter],
  );

  const setStatus = useCallback(
    (value: string) => {
      if (isStatus(value)) setFilter({ status: value });
    },
    [setFilter],
  );

  const refresh = useCallback(() => void loadReports(), [loadReports]);

  /** Kosongkan teks pencarian + semua chip. */
  const resetAll = useCallback(() => {
    setSearchText('');
    setQuery('');
    resetFilter();
  }, [setQuery, resetFilter]);

  const hasActiveFilter =
    searchText.trim() !== '' || filter.categories.length > 0 || filter.status !== 'semua';

  return {
    filter,
    searchText,
    isLoading,
    error,
    totalCount,
    hasActiveFilter,
    onSearch,
    toggleCategory,
    setStatus,
    refresh,
    resetAll,
  };
}
