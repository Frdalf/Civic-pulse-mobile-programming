import { StyleSheet } from 'react-native';

import { CATEGORY_META } from '@/constants/categories';
import type { ReportCategory } from '@/types';

/**
 * Warna titik kategori dibuat SEKALI via StyleSheet, bukan objek inline
 * `{ backgroundColor }` yang dibuat ulang di setiap render item list.
 */
export const CATEGORY_DOT = StyleSheet.create(
  Object.fromEntries(
    Object.entries(CATEGORY_META).map(([key, meta]) => [key, { backgroundColor: meta.color }]),
  ) as Record<ReportCategory, { backgroundColor: string }>,
);
