import { memo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { CONTENT_MAX_WIDTH } from '@/hooks/useResponsiveLayout';

interface Props {
  title: string;
  description?: string;
  children?: ReactNode;
  /** Batasi lebar konten (CONTENT_MAX_WIDTH) & pusatkan — untuk layar non-list di landscape. */
  constrainWidth?: boolean;
}

function ScreenPlaceholderBase({ title, description, children, constrainWidth }: Props) {
  // Inset via hook (bukan SafeAreaView native) agar bisa di-override OfflineBanner.
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right },
      ]}
    >
      <View style={[styles.flex, constrainWidth && styles.constrained]}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {description ? <Text style={styles.description}>{description}</Text> : null}
        </View>
        {children}
      </View>
    </View>
  );
}

export const ScreenPlaceholder = memo(ScreenPlaceholderBase);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  constrained: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  header: { paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  description: { marginTop: 4, fontSize: 14, color: colors.textMuted },
});
