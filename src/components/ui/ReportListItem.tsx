import { memo } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CATEGORY_META, STATUS_LABEL } from '@/constants/categories';
import { colors } from '@/constants/colors';
import type { Report } from '@/types';

import { CATEGORY_DOT } from './categoryStyles';

interface Props {
  report: Report;
  onPress(id: string): void;
  /** Posisi di list; hanya ~10 item pertama yang dianimasikan saat masuk. */
  index?: number;
  /** Gaya kontainer (mis. flex: 1 untuk tata letak 2 kolom). Harus stabil (StyleSheet). */
  style?: StyleProp<ViewStyle>;
}

const ANIMATED_ITEMS = 10;
const STAGGER_MS = 40;

function ReportListItemBase({ report, onPress, index = ANIMATED_ITEMS, style }: Props) {
  const meta = CATEGORY_META[report.category];
  const entering =
    index < ANIMATED_ITEMS ? FadeInDown.delay(index * STAGGER_MS).duration(250) : undefined;

  return (
    <Animated.View entering={entering} style={[styles.wrap, style]}>
      <Pressable
        onPress={() => onPress(report.id)}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`Laporan ${meta.label}, status ${STATUS_LABEL[report.status]}${
          report.pendingSync ? ', menunggu dikirim' : ''
        }. ${report.description}`}
        accessibilityHint="Buka detail laporan"
      >
        <View style={[styles.dot, CATEGORY_DOT[report.category]]} />
        <View style={styles.body}>
          <Text style={styles.category}>{meta.label}</Text>
          <Text style={styles.description} numberOfLines={2}>
            {report.description}
          </Text>
        </View>
        <Text style={[styles.status, report.pendingSync && styles.pending]}>
          {report.pendingSync ? 'Menunggu' : STATUS_LABEL[report.status]}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export const ReportListItem = memo(ReportListItemBase);

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginBottom: 8 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  dot: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
  body: { flex: 1 },
  category: { fontWeight: '600', color: colors.text },
  description: { marginTop: 2, color: colors.textMuted },
  status: { marginLeft: 8, fontSize: 12, color: colors.primary, fontWeight: '600' },
  pending: { color: colors.warningText },
});
