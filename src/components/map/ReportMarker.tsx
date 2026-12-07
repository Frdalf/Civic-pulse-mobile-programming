import React, { memo, useCallback, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Callout, Marker } from 'react-native-maps';

import { CATEGORY_META, STATUS_LABEL } from '@/constants/categories';
import type { Coordinate, Report, ReportCategory } from '@/types';
import { formatDistance, haversineKm } from '@/utils/haversine';

const CATEGORY_ICONS: Record<ReportCategory, string> = {
  jalan_rusak: '🚧',
  lampu_mati: '💡',
  drainase: '🚰',
  banjir: '🌊',
  longsor: '⛰️',
  pohon_tumbang: '🪵',
  lainnya: '📍',
};

export interface ReportMarkerProps {
  report: Report;
  userLocation: Coordinate | null;
  onCalloutPress?: (report: Report) => void;
}

function getDistanceLabel(userLocation: Coordinate | null, target: Coordinate): string {
  if (!userLocation) return 'Menunggu lokasi...';
  return formatDistance(haversineKm(userLocation, target));
}

/**
 * Komponen Marker untuk laporan warga (Orang 2 — dioptimalkan di Minggu 4).
 *
 * Optimasi 60 FPS:
 * - `tracksViewChanges={false}` langsung (tanpa timer per marker).
 * - `React.memo` dengan comparator kustom berbasis label jarak terformat,
 *   sehingga pergerakan GPS kecil yang tidak mengubah teks jarak tidak memicu re-render.
 */
function ReportMarkerComponent({
  report,
  userLocation,
  onCalloutPress,
}: ReportMarkerProps) {
  const meta = CATEGORY_META[report.category] ?? CATEGORY_META.lainnya;
  const icon = CATEGORY_ICONS[report.category] ?? '📍';
  const statusText = STATUS_LABEL[report.status] ?? report.status;

  const coordinate = useMemo(
    () => ({
      latitude: report.location.latitude,
      longitude: report.location.longitude,
    }),
    [report.location.latitude, report.location.longitude],
  );

  const distanceLabel = useMemo(
    () => getDistanceLabel(userLocation, report.location),
    [userLocation, report.location],
  );

  const handleCalloutPress = useCallback(() => {
    onCalloutPress?.(report);
  }, [onCalloutPress, report]);

  return (
    <Marker coordinate={coordinate} tracksViewChanges={false}>
      {/* Visual Marker Pin Custom */}
      <View style={[styles.markerContainer, { borderColor: meta.color }]}>
        <View style={[styles.markerBadge, { backgroundColor: meta.color }]}>
          <Text style={styles.markerIcon}>{icon}</Text>
        </View>
        <View style={[styles.markerArrow, { borderTopColor: meta.color }]} />
      </View>

      {/* Callout Informasi & Jarak */}
      <Callout tooltip={false} onPress={handleCalloutPress} style={styles.callout}>
        <View style={styles.calloutContent}>
          <View style={styles.calloutHeader}>
            <View style={[styles.categoryTag, { backgroundColor: meta.color }]}>
              <Text style={styles.categoryTagText}>{meta.label}</Text>
            </View>
            <View style={styles.statusTag}>
              <Text style={styles.statusTagText}>{statusText}</Text>
            </View>
          </View>

          <Text style={styles.calloutDescription} numberOfLines={2}>
            {report.description}
          </Text>

          <View style={styles.calloutFooter}>
            <Text style={styles.distanceText}>
              📍 Jarak: <Text style={styles.distanceValue}>{distanceLabel}</Text>
            </Text>
            <Text style={styles.detailHint}>Ketuk untuk detail →</Text>
          </View>
        </View>
      </Callout>
    </Marker>
  );
}

function areReportMarkerPropsEqual(
  prev: ReportMarkerProps,
  next: ReportMarkerProps,
): boolean {
  return (
    prev.report.id === next.report.id &&
    prev.report.category === next.report.category &&
    prev.report.status === next.report.status &&
    prev.report.description === next.report.description &&
    prev.report.location.latitude === next.report.location.latitude &&
    prev.report.location.longitude === next.report.location.longitude &&
    prev.onCalloutPress === next.onCalloutPress &&
    getDistanceLabel(prev.userLocation, prev.report.location) ===
      getDistanceLabel(next.userLocation, next.report.location)
  );
}

export const ReportMarker = memo(ReportMarkerComponent, areReportMarkerPropsEqual);

const styles = StyleSheet.create({
  markerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 48,
  },
  markerBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  markerIcon: {
    fontSize: 18,
  },
  markerArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    alignSelf: 'center',
    marginTop: -1,
  },
  callout: {
    width: 250,
    padding: 2,
  },
  calloutContent: {
    gap: 6,
  },
  calloutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  categoryTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    flexShrink: 1,
  },
  categoryTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  statusTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#ECEFF1',
  },
  statusTagText: {
    color: '#455A64',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  calloutDescription: {
    fontSize: 12,
    color: '#263238',
    lineHeight: 16,
  },
  calloutFooter: {
    marginTop: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#CFD8DC',
    paddingTop: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  distanceText: {
    fontSize: 11,
    color: '#607D8B',
  },
  distanceValue: {
    fontWeight: 'bold',
    color: '#1B1F1D',
  },
  detailHint: {
    fontSize: 10,
    color: '#0B6E4F',
    fontWeight: '600',
  },
});
