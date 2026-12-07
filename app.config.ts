import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Konfigurasi dinamis di atas app.json (Orang 1, Minggu 5).
 *
 * API key Google Maps Android TIDAK di-commit: dibaca dari environment variable
 * `GOOGLE_MAPS_ANDROID_API_KEY` (lokal: .env, build: EAS environment variables).
 * Tanpa key, peta di APK hasil EAS Build tampil kosong (Expo Go memakai key miliknya sendiri).
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const mapsKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY;
  if (!mapsKey && process.env.EAS_BUILD_PLATFORM === 'android') {
    console.warn(
      '[app.config] GOOGLE_MAPS_ANDROID_API_KEY kosong — peta akan tampil kosong di APK.',
    );
  }
  return {
    ...config,
    name: config.name ?? 'Civic Pulse',
    slug: config.slug ?? 'civic-pulse',
    android: {
      ...config.android,
      config: { googleMaps: { apiKey: mapsKey } },
    },
  };
};
