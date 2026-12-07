import { memo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

import { Button } from './Button';

interface Props {
  error: Error;
  onRetry(): void;
}

/** Layar pengganti saat terjadi error render (dipakai ErrorBoundary di root layout). */
function CrashScreenBase({ error, onRetry }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 48 }]}
    >
      <Text style={styles.icon} accessibilityElementsHidden importantForAccessibility="no">
        😵
      </Text>
      <Text style={styles.title} accessibilityRole="header">
        Terjadi kesalahan
      </Text>
      <Text style={styles.message}>
        Maaf, ada yang tidak beres di aplikasi. Data Anda aman. Silakan muat ulang.
      </Text>
      {__DEV__ ? <Text style={styles.detail}>{error.message}</Text> : null}
      <View style={styles.action}>
        <Button label="Muat ulang" onPress={onRetry} />
      </View>
    </ScrollView>
  );
}

export const CrashScreen = memo(CrashScreenBase);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, alignItems: 'center' },
  icon: { fontSize: 56, marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  message: { marginTop: 8, fontSize: 15, color: colors.textMuted, textAlign: 'center' },
  detail: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    backgroundColor: colors.surface,
    color: colors.danger,
    fontSize: 12,
    alignSelf: 'stretch',
  },
  action: { marginTop: 24, alignSelf: 'stretch' },
});
