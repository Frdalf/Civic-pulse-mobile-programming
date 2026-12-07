import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/colors';

import { Skeleton } from './Skeleton';

/** Meniru bentuk VaultListItem (nama, meta, tombol hapus). */
function VaultListItemSkeletonBase() {
  return (
    <View style={styles.card}>
      <View style={styles.body}>
        <Skeleton width="60%" height={14} />
        <Skeleton width="35%" height={11} style={styles.line} />
      </View>
      <Skeleton width={44} height={14} style={styles.action} />
    </View>
  );
}

export const VaultListItemSkeleton = memo(VaultListItemSkeletonBase);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  body: { flex: 1 },
  line: { marginTop: 6 },
  action: { marginLeft: 12 },
});
