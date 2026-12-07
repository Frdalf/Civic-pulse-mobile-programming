import { memo, useCallback } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors } from '@/constants/colors';

interface Props {
  label: string;
  onPress(): void;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
}

const PRESS_SCALE = 0.96;
const PRESS_MS = 90;

/** Tombol utama. Efek tekan scale 0.96 berjalan di UI thread (transform, bukan layout). */
function ButtonBase({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  accessibilityHint,
}: Props) {
  const isDisabled = !!(disabled || loading);
  const scale = useSharedValue(1);

  const onPressIn = useCallback(() => {
    scale.set(withTiming(PRESS_SCALE, { duration: PRESS_MS }));
  }, [scale]);
  const onPressOut = useCallback(() => {
    scale.set(withTiming(1, { duration: PRESS_MS }));
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: isDisabled, busy: !!loading }}
        style={[styles.base, styles[variant], isDisabled && styles.dimmed]}
      >
        {loading ? (
          <ActivityIndicator
            color={variant === 'secondary' ? colors.primary : colors.primaryText}
          />
        ) : (
          <Text style={[styles.label, variant === 'secondary' && styles.labelSecondary]}>
            {label}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

export const Button = memo(ButtonBase);

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary },
  danger: { backgroundColor: colors.danger },
  dimmed: { opacity: 0.6 },
  label: { color: colors.primaryText, fontWeight: '600', fontSize: 16, textAlign: 'center' },
  labelSecondary: { color: colors.primary },
});
