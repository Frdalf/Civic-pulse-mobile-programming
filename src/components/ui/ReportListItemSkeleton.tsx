import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/colors';

import { Skeleton } from './Skeleton';

/** Meniru bentuk ReportListItem (titik kategori, dua baris teks, status). */
function ReportListItemSkeletonBase() {
  return (
    <View style={styles.card}>
      <Skeleton width={12} height={12} radius={6} style={styles.dot} />
      <View style={styles.body}>
        <Skeleton width="40%" height={14} />
        <Skeleton width="90%" height={12} style={styles.line} />
      </View>
      <Skeleton width={56} height={12} style={styles.status} />
    </View>
  );
}

export const ReportListItemSkeleton = memo(ReportListItemSkeletonBase);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  dot: { marginRight: 12 },
  body: { flex: 1 },
  line: { marginTop: 6 },
  status: { marginLeft: 8 },
});
