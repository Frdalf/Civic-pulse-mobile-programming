import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import {
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ListRenderItem,
} from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { ErrorText } from '@/components/ui/ErrorText';
import { ReportListItemSkeleton } from '@/components/ui/ReportListItemSkeleton';
import { ReportListItem } from '@/components/ui/ReportListItem';
import { ScreenPlaceholder } from '@/components/ui/ScreenPlaceholder';
import { SearchBar } from '@/components/ui/SearchBar';
import { StateView } from '@/components/ui/StateView';
import { CATEGORY_META, REPORT_CATEGORIES, STATUS_LABEL } from '@/constants/categories';
import { useReportFilter } from '@/hooks/useReportFilter';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useReportListControls } from '@/hooks/useReportListControls';
import type { Report, ReportStatus } from '@/types';

const keyExtractor = (r: Report) => r.id;
const SKELETON_ROWS = [0, 1, 2, 3, 4, 5];
const goToCreate = () => router.push('/create');
const STATUS_OPTIONS: (ReportStatus | 'semua')[] = [
  'semua',
  'baru',
  'diverifikasi',
  'diproses',
  'selesai',
];

export default function ReportsScreen() {
  const { results, isSearching, setQuery } = useReportFilter();
  const c = useReportListControls(setQuery);
  const { listColumns } = useResponsiveLayout();
  const twoColumns = listColumns === 2;

  const openDetail = useCallback((id: string) => {
    router.push({ pathname: '/report/[id]', params: { id } });
  }, []);

  const renderItem = useCallback<ListRenderItem<Report>>(
    ({ item, index }) => (
      <ReportListItem
        report={item}
        index={index}
        onPress={openDetail}
        style={twoColumns ? styles.itemTwoCol : undefined}
      />
    ),
    [openDetail, twoColumns],
  );

  // Elemen empty state di-memo: elemen baru tiap render membuat FlatList ikut render ulang
  // (layar ini render ulang di setiap ketikan search).
  const hasReports = c.totalCount > 0;
  const { resetAll } = c;
  const emptyComponent = useMemo(
    () =>
      hasReports ? (
        <StateView
          icon="🔍"
          title="Tidak ada yang cocok"
          message="Coba kata kunci lain atau ubah filter."
          actionLabel="Reset filter"
          onAction={resetAll}
        />
      ) : (
        <StateView
          icon="📭"
          title="Belum ada laporan"
          message="Jadilah yang pertama melaporkan masalah di sekitarmu."
          actionLabel="Buat laporan pertama"
          onAction={goToCreate}
        />
      ),
    [hasReports, resetAll],
  );

  return (
    <ScreenPlaceholder title="Laporan" description={`${results.length} laporan`}>
      <View style={styles.controls}>
        <SearchBar value={c.searchText} onChangeText={c.onSearch} busy={isSearching} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row}>
          {REPORT_CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              label={CATEGORY_META[cat].label}
              color={CATEGORY_META[cat].color}
              value={cat}
              selected={c.filter.categories.includes(cat)}
              onPress={c.toggleCategory}
              role="checkbox"
              accessibilityHint="Saring laporan berdasarkan kategori ini"
            />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row}>
          {STATUS_OPTIONS.map((st) => (
            <Chip
              key={st}
              label={st === 'semua' ? 'Semua status' : STATUS_LABEL[st]}
              value={st}
              selected={c.filter.status === st}
              onPress={c.setStatus}
              accessibilityHint="Saring laporan berdasarkan status"
            />
          ))}
        </ScrollView>
        {/* Error saat data cache masih ada: tampilkan pesan, data lama tetap terlihat. */}
        {c.error && c.totalCount > 0 ? <ErrorText message={c.error} /> : null}
      </View>
      {c.isLoading && c.totalCount === 0 ? (
        <View accessibilityLabel="Memuat laporan" accessibilityState={{ busy: true }}>
          {SKELETON_ROWS.map((i) => (
            <ReportListItemSkeleton key={i} />
          ))}
        </View>
      ) : c.error && c.totalCount === 0 ? (
        <StateView
          tone="error"
          icon="⚠️"
          title="Gagal memuat laporan"
          message={c.error}
          actionLabel="Coba lagi"
          onAction={c.refresh}
        />
      ) : (
        <FlatList
          // numColumns tidak bisa diubah saat runtime → key berubah agar FlatList di-mount ulang.
          key={`cols-${listColumns}`}
          numColumns={listColumns}
          contentContainerStyle={twoColumns ? styles.listTwoCol : undefined}
          data={results}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          refreshing={c.isLoading}
          onRefresh={c.refresh}
          keyboardDismissMode="on-drag"
          ListEmptyComponent={emptyComponent}
          // Virtualisasi: render awal kecil, batch kecil, jendela render sempit.
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={50}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          // getItemLayout sengaja TIDAK dipakai: tinggi item bergantung panjang deskripsi
          // (1–2 baris) dan skala font aksesibilitas, jadi tidak tetap.
        />
      )}
    </ScreenPlaceholder>
  );
}

const styles = StyleSheet.create({
  controls: { paddingHorizontal: 16 },
  row: { flexGrow: 0, marginBottom: 4 },
  listTwoCol: { paddingHorizontal: 8 },
  itemTwoCol: { flex: 1, marginHorizontal: 8 },
});
