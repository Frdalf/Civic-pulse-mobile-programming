import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView from 'react-native-maps';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import { ReportMarker } from '@/components/map/ReportMarker';
import { CATEGORY_DOT } from '@/components/ui/categoryStyles';
import { ReportDetailSkeleton } from '@/components/ui/ReportDetailSkeleton';
import { StateView } from '@/components/ui/StateView';
import { CATEGORY_META, STATUS_LABEL } from '@/constants/categories';
import { colors } from '@/constants/colors';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useReportStore } from '@/store';
import type { ReportStatus } from '@/types';
import { formatWatermarkCoordinates, formatWatermarkDate } from '@/utils/watermark';

const STATUS_STEPS: ReportStatus[] = ['baru', 'diverifikasi', 'diproses', 'selesai'];
const MINI_MAP_DELTA = { latitudeDelta: 0.005, longitudeDelta: 0.005 };

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { report, isLoading, error, loadReports } = useReportStore(
    useShallow((s) => ({
      report: s.reports.find((r) => r.id === id),
      isLoading: s.isLoading,
      error: s.error,
      loadReports: s.loadReports,
    })),
  );
  const insets = useSafeAreaInsets();
  const { isLandscape } = useResponsiveLayout();
  // Format tanggal WIB hanya dihitung ulang bila waktu laporan berubah.
  const createdAt = report?.createdAt;
  const createdLabel = useMemo(
    () => (createdAt ? formatWatermarkDate(new Date(createdAt)) : ''),
    [createdAt],
  );

  if (!report) {
    if (isLoading) return <ReportDetailSkeleton />;
    if (error) {
      return (
        <View style={styles.center}>
          <StateView
            tone="error"
            icon="⚠️"
            title="Gagal memuat laporan"
            message={error}
            actionLabel="Coba lagi"
            onAction={() => void loadReports()}
          />
        </View>
      );
    }
    return (
      <View style={styles.center}>
        <StateView
          icon="🗂️"
          title="Laporan tidak ditemukan"
          message="Laporan mungkin sudah dihapus."
          actionLabel="Kembali ke daftar"
          onAction={() => (router.canGoBack() ? router.back() : router.replace('/reports'))}
        />
      </View>
    );
  }

  const meta = CATEGORY_META[report.category];
  const stepIndex = STATUS_STEPS.indexOf(report.status);

  const media = (
    <>
      {report.photoUrl ? (
        <Animated.Image
          entering={FadeIn.duration(300)}
          source={{ uri: report.photoUrl }}
          style={styles.photo}
          resizeMode="cover"
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Foto laporan ${meta.label} dengan watermark lokasi dan waktu`}
        />
      ) : (
        <View style={[styles.photo, styles.noPhoto]}>
          <Text style={styles.muted}>Tanpa foto</Text>
        </View>
      )}
    </>
  );

  const miniMap = (
    <>
      <Text style={styles.section} accessibilityRole="header">
        Lokasi
      </Text>
      <Text style={styles.muted}>{formatWatermarkCoordinates(report.location)}</Text>
      <View style={styles.mapWrap}>
        <MapView
          style={StyleSheet.absoluteFill}
          initialRegion={{ ...report.location, ...MINI_MAP_DELTA }}
          scrollEnabled={false}
          zoomEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          liteMode
          accessibilityLabel="Peta lokasi laporan"
        >
          <ReportMarker report={report} userLocation={null} />
        </MapView>
      </View>
    </>
  );

  const info = (
    <>
      <View style={styles.titleRow}>
        <View style={[styles.dot, CATEGORY_DOT[report.category]]} />
        <Text style={styles.title} accessibilityRole="header">
          {meta.label}
        </Text>
      </View>
      <Text style={styles.muted}>{createdLabel}</Text>
      {report.pendingSync ? <Text style={styles.pending}>Menunggu dikirim (offline)</Text> : null}

      <Text style={styles.description}>{report.description}</Text>

      <Text style={styles.section} accessibilityRole="header">
        Status
      </Text>
      <View
        style={styles.steps}
        accessible
        accessibilityLabel={`Status: ${STATUS_LABEL[report.status]}, tahap ${stepIndex + 1} dari ${STATUS_STEPS.length}`}
      >
        {STATUS_STEPS.map((st, i) => (
          <View key={st} style={styles.step}>
            <View style={[styles.stepBar, i <= stepIndex && styles.stepBarDone]} />
            <Text style={[styles.stepLabel, i === stepIndex && styles.stepLabelActive]}>
              {STATUS_LABEL[st]}
            </Text>
          </View>
        ))}
      </View>
    </>
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        {
          paddingBottom: insets.bottom + 24,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
        },
      ]}
    >
      {isLandscape ? (
        // Landscape: foto + peta di kiri, info di kanan.
        <View style={styles.row}>
          <View style={styles.colMedia}>
            {media}
            {miniMap}
          </View>
          <View style={styles.colInfo}>{info}</View>
        </View>
      ) : (
        <>
          {media}
          {info}
          {miniMap}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16 },
  center: { flex: 1, justifyContent: 'center', backgroundColor: colors.background },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 12, backgroundColor: colors.border },
  noPhoto: { alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  row: { flexDirection: 'row', gap: 24 },
  colMedia: { flex: 1 },
  colInfo: { flex: 1 },
  dot: { width: 14, height: 14, borderRadius: 7, marginRight: 8 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  muted: { color: colors.textMuted, marginTop: 2 },
  pending: { marginTop: 6, color: colors.warningText, fontWeight: '600' },
  description: { marginTop: 12, fontSize: 16, lineHeight: 22, color: colors.text },
  section: { marginTop: 20, marginBottom: 6, fontWeight: '700', color: colors.text },
  steps: { flexDirection: 'row' },
  step: { flex: 1, marginRight: 4 },
  stepBar: { height: 6, borderRadius: 3, backgroundColor: colors.border },
  stepBarDone: { backgroundColor: colors.primary },
  stepLabel: { marginTop: 4, fontSize: 11, color: colors.textMuted },
  stepLabelActive: { color: colors.primary, fontWeight: '700' },
  mapWrap: { marginTop: 8, height: 180, borderRadius: 12, overflow: 'hidden' },
});
