import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/colors';

import { Skeleton } from './Skeleton';

/** Meniru tata letak layar detail laporan (foto, judul, deskripsi, status, peta mini). */
function ReportDetailSkeletonBase() {
  return (
    <View
      style={styles.root}
      accessibilityLabel="Memuat detail laporan"
      accessibilityState={{ busy: true }}
    >
      <Skeleton height={260} radius={12} />
      <Skeleton width="50%" height={22} style={styles.gapLg} />
      <Skeleton width="35%" height={12} style={styles.gapSm} />
      <Skeleton width="100%" height={14} style={styles.gapLg} />
      <Skeleton width="80%" height={14} style={styles.gapSm} />
      <Skeleton width="100%" height={6} style={styles.gapXl} />
      <Skeleton width="100%" height={180} radius={12} style={styles.gapXl} />
    </View>
  );
}

export const ReportDetailSkeleton = memo(ReportDetailSkeletonBase);

const styles = StyleSheet.create({
  root: { flex: 1, padding: 16, backgroundColor: colors.background },
  gapSm: { marginTop: 8 },
  gapLg: { marginTop: 16 },
  gapXl: { marginTop: 24 },
});
