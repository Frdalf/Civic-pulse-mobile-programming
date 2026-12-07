import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import MapView, { type Region } from 'react-native-maps';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClusterMarker } from '@/components/map/ClusterMarker';
import { ReportMarker } from '@/components/map/ReportMarker';
import { ZoneCircle } from '@/components/map/ZoneCircle';
import { colors } from '@/constants/colors';
import { MALANG_CENTER } from '@/constants/config';
import { useGeofence } from '@/hooks/useGeofence';
import { useLocationTracking } from '@/hooks/useLocationTracking';
import { useReportStore, useZoneStore } from '@/store';
import type { Report } from '@/types';
import {
  clusterReports,
  MAX_VISIBLE_MARKERS,
  type ClusterMarkerItem,
  type MapRegion,
} from '@/utils/mapCluster';

const INITIAL_REGION: MapRegion = {
  latitude: MALANG_CENTER.latitude,
  longitude: MALANG_CENTER.longitude,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
};

const MIN_ZOOM_DELTA = 0.005;

/**
 * Layar Peta Laporan Warga, LBS & Geofencing (Orang 2 — Minggu 1, 3 & 4).
 * Menampilkan sebaran laporan warga dengan clustering spasial + batas marker (60 FPS),
 * zona rawan bencana ber-radius, posisi perangkat, serta notifikasi geofence real-time.
 */
export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const mapRef = useRef<MapView | null>(null);
  const [region, setRegion] = useState<MapRegion>(INITIAL_REGION);

  // Precision selectors sesuai konvensi Zustand UDF
  const reports = useReportStore((s) => s.reports);
  // Zona dimuat dari Supabase oleh layout tab (useZoneStore.loadZones).
  const zones = useZoneStore((s) => s.zones);

  // Hook LBS adaptif (milik Orang 2)
  const { location, error: locationError, permission } = useLocationTracking();

  // Hook Geofencing aktif & notifikasi lokal masuk zona (milik Orang 2)
  const { insideZones } = useGeofence(zones, location);

  // Clustering berbasis grid viewport + batas maksimal marker untuk menjaga 60 FPS
  const { items: mapItems, isCapped } = useMemo(
    () => clusterReports(reports, region, { maxMarkers: MAX_VISIBLE_MARKERS }),
    [reports, region],
  );

  const handleRegionChangeComplete = useCallback((nextRegion: Region) => {
    setRegion({
      latitude: nextRegion.latitude,
      longitude: nextRegion.longitude,
      latitudeDelta: nextRegion.latitudeDelta,
      longitudeDelta: nextRegion.longitudeDelta,
    });
  }, []);

  const handleCalloutPress = useCallback(
    (report: Report) => {
      router.push({
        pathname: '/report/[id]',
        params: { id: report.id },
      });
    },
    [router],
  );

  const handleClusterPress = useCallback(
    (cluster: ClusterMarkerItem) => {
      if (!mapRef.current) return;
      mapRef.current.animateToRegion(
        {
          latitude: cluster.coordinate.latitude,
          longitude: cluster.coordinate.longitude,
          latitudeDelta: Math.max(region.latitudeDelta / 2.2, MIN_ZOOM_DELTA),
          longitudeDelta: Math.max(region.longitudeDelta / 2.2, MIN_ZOOM_DELTA),
        },
        350,
      );
    },
    [region.latitudeDelta, region.longitudeDelta],
  );

  const handleCenterUserLocation = useCallback(() => {
    if (location && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        500,
      );
    }
  }, [location]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={INITIAL_REGION}
        onRegionChangeComplete={handleRegionChangeComplete}
        showsUserLocation={permission === 'granted'}
        showsMyLocationButton={false}
        showsCompass={true}
      >
        {/* Lingkaran Zona Rawan Bencana */}
        {zones.map((zone) => (
          <ZoneCircle key={zone.id} zone={zone} />
        ))}

        {/* Marker Laporan Warga (terklaster saat zoom jauh, dibatasi maks. 50 titik) */}
        {mapItems.map((item) =>
          item.type === 'cluster' ? (
            <ClusterMarker
              key={item.id}
              cluster={item}
              onPress={handleClusterPress}
            />
          ) : (
            <ReportMarker
              key={item.id}
              report={item.report}
              userLocation={location}
              onCalloutPress={handleCalloutPress}
            />
          ),
        )}
      </MapView>

      {/* Floating Info Banner & Status Zona/Izin — adaptif portrait/landscape */}
      <View
        style={[
          styles.topOverlay,
          { top: insets.top + 8 },
          isLandscape && styles.topOverlayLandscape,
        ]}
      >
        <View style={styles.badgeCard}>
          <Text style={styles.badgeTitle} accessibilityRole="header">
            Peta Civic Pulse
          </Text>
          <Text style={styles.badgeSubtitle}>
            {reports.length} laporan · {zones.length} zona rawan
            {isCapped ? ` · maks. ${MAX_VISIBLE_MARKERS} titik` : ''}
          </Text>
        </View>

        {insideZones.length > 0 && (
          <View style={styles.dangerBanner} accessibilityLiveRegion="polite">
            <Text style={styles.dangerText}>
              🚨 Anda berada di dalam zona: {insideZones.map((z) => z.name).join(', ')}
            </Text>
          </View>
        )}

        {permission === 'denied' && (
          <View style={styles.warningBanner}>
            <Text style={styles.warningText}>
              ⚠️ {locationError ?? 'Izin lokasi dinonaktifkan. Jarak belum dapat dihitung.'}
            </Text>
          </View>
        )}
      </View>

      {/* Tombol Aksi Cepat: Pusatkan ke Lokasi Saya (target sentuh 48x48 >= 44px) */}
      {permission === 'granted' && location && (
        <TouchableOpacity
          style={[styles.myLocationFab, { bottom: insets.bottom + 24 }]}
          onPress={handleCenterUserLocation}
          activeOpacity={0.8}
          accessibilityLabel="Pusatkan peta ke lokasi saya"
          accessibilityRole="button"
        >
          <Text style={styles.myLocationFabIcon}>🎯</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  map: {
    ...StyleSheet.absoluteFill,
  },
  topOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    gap: 8,
    pointerEvents: 'box-none',
  },
  topOverlayLandscape: {
    maxWidth: 360,
  },
  badgeCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  badgeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  badgeSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  dangerBanner: {
    backgroundColor: 'rgba(255, 235, 238, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
  },
  dangerText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  warningBanner: {
    backgroundColor: 'rgba(255, 243, 224, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  warningText: {
    fontSize: 12,
    color: '#8D6E63',
  },
  myLocationFab: {
    position: 'absolute',
    right: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  myLocationFabIcon: {
    fontSize: 22,
  },
});
