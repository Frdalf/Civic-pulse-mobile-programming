import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

import { Button } from './Button';

interface Props {
  /** Emoji ilustrasi (tanpa library ikon tambahan). */
  icon: string;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?(): void;
  /** 'error' memakai tombol merah & diumumkan pembaca layar sebagai alert. */
  tone?: 'neutral' | 'error';
}

/** Tampilan empty state / error state dengan tombol aksi opsional. */
function StateViewBase({ icon, title, message, actionLabel, onAction, tone = 'neutral' }: Props) {
  return (
    <View
      style={styles.root}
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion={tone === 'error' ? 'polite' : undefined}
    >
      <Text style={styles.icon} accessibilityElementsHidden importantForAccessibility="no">
        {icon}
      </Text>
      <Text style={[styles.title, tone === 'error' && styles.titleError]}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button
            label={actionLabel}
            onPress={onAction}
            variant={tone === 'error' ? 'danger' : 'primary'}
          />
        </View>
      ) : null}
    </View>
  );
}

export const StateView = memo(StateViewBase);

const styles = StyleSheet.create({
  root: { alignItems: 'center', paddingHorizontal: 32, paddingVertical: 40 },
  icon: { fontSize: 48, marginBottom: 12 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'center' },
  titleError: { color: colors.danger },
  message: { marginTop: 6, fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  action: { marginTop: 20, alignSelf: 'stretch' },
});
