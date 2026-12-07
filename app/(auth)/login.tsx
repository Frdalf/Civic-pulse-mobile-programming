import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { FormScreen } from '@/components/ui/FormScreen';
import { TextField } from '@/components/ui/TextField';
import { colors } from '@/constants/colors';
import { isSupabaseConfigured } from '@/services/supabase';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useAuthStore } from '@/store';

export default function LoginScreen() {
  const { isLandscape } = useResponsiveLayout();
  const login = useAuthStore((s) => s.login);
  const hydrate = useAuthStore((s) => s.hydrate);
  const hydrateError = useAuthStore((s) => s.hydrateError);
  const [retrying, setRetrying] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(
    isSupabaseConfigured ? null : 'Supabase belum dikonfigurasi (.env kosong).',
  );
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email.trim() || !password) {
      setError('Email dan password wajib diisi.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await login(email, password); // auth gate otomatis pindah ke (tabs)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal masuk.');
      setLoading(false);
    }
  };

  // Sesi lama gagal dipulihkan karena offline: token masih tersimpan, cukup coba lagi.
  const retryRestore = async () => {
    setRetrying(true);
    await hydrate(); // tidak pernah reject; hasilnya di user / hydrateError
    setRetrying(false);
  };

  return (
    <FormScreen>
      <Text style={[styles.title, isLandscape && styles.titleCompact]} accessibilityRole="header">
        Civic Pulse
      </Text>
      <Text style={styles.subtitle}>Masuk untuk melaporkan masalah di kotamu.</Text>
      {hydrateError ? (
        <View style={styles.notice} accessibilityRole="alert">
          <Text style={styles.noticeText}>
            Sesi sebelumnya belum bisa dipulihkan. {hydrateError}
          </Text>
          <Button
            label="Coba pulihkan sesi"
            variant="secondary"
            onPress={retryRestore}
            loading={retrying}
          />
        </View>
      ) : null}
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="nama@email.com"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
      />
      <ErrorText message={error} />
      <Button label="Masuk" onPress={onSubmit} loading={loading} />
      <Link href="/register" style={styles.link}>
        Belum punya akun? Daftar
      </Link>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  notice: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.warning,
    gap: 8,
  },
  noticeText: { color: colors.warningText },
  titleCompact: { marginTop: 8 },
  title: { marginTop: 48, fontSize: 32, fontWeight: '800', color: colors.primary },
  subtitle: { marginTop: 4, marginBottom: 24, color: colors.textMuted },
  link: {
    marginTop: 16,
    padding: 12,
    textAlign: 'center',
    color: colors.primary,
    fontWeight: '600',
  },
});
