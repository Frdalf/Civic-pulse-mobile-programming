import { memo, useCallback, useEffect, useMemo } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors, readableTextOn } from '@/constants/colors';

interface Props {
  label: string;
  selected: boolean;
  color?: string;
  /** Nilai yang dikirim ke onPress — supaya parent bisa memberi handler stabil (useCallback)
   *  untuk semua chip, bukan arrow function inline yang mematahkan React.memo. */
  value: string;
  onPress(value: string): void;
  /** 'checkbox' untuk pilihan ganda (kategori), 'radio' untuk pilih satu (status). */
  role?: 'radio' | 'checkbox';
  accessibilityHint?: string;
}

const TRANSITION_MS = 180;

/** Chip filter. Warna latar & teks bertransisi halus saat aktif (UI thread). */
function ChipBase({
  label,
  selected,
  color = colors.primary,
  value,
  onPress,
  role = 'radio',
  accessibilityHint,
}: Props) {
  const progress = useSharedValue(selected ? 1 : 0);
  const selectedText = useMemo(() => readableTextOn(color), [color]);
  const borderStyle = useMemo(() => ({ borderColor: color }), [color]);
  const handlePress = useCallback(() => onPress(value), [onPress, value]);

  useEffect(() => {
    progress.set(withTiming(selected ? 1 : 0, { duration: TRANSITION_MS }));
  }, [selected, progress]);

  const chipStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [colors.surface, color]),
  }));
  const textStyle = useAnimatedStyle(() => ({
    color: interpolateColor(progress.get(), [0, 1], [colors.text, selectedText]),
  }));

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole={role}
      accessibilityState={role === 'checkbox' ? { checked: selected } : { selected }}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      hitSlop={4}
      style={styles.pressable}
    >
      <Animated.View style={[styles.chip, borderStyle, chipStyle]}>
        <Animated.Text style={[styles.text, selected && styles.textSelected, textStyle]}>
          {label}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

export const Chip = memo(ChipBase);

const styles = StyleSheet.create({
  pressable: { marginRight: 8, marginBottom: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
  },
  text: { fontSize: 14 },
  textSelected: { fontWeight: '600' },
});
