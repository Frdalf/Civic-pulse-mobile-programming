import { useCallback, useMemo } from 'react';
import { Alert, FlatList, Platform, StyleSheet, View, type ListRenderItem } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { ScreenPlaceholder } from '@/components/ui/ScreenPlaceholder';
import { StateView } from '@/components/ui/StateView';
import { VaultListItem } from '@/components/ui/VaultListItem';
import { VaultListItemSkeleton } from '@/components/ui/VaultListItemSkeleton';
import { useVault } from '@/hooks/useVault';
import type { VaultDocument } from '@/types';

const keyExtractor = (d: VaultDocument) => d.id;
const SKELETON_ROWS = [0, 1, 2, 3];

export default function VaultScreen() {
  const { documents, isLoading, isAdding, error, loadError, add, remove, preview, reload } =
    useVault();

  const confirmRemove = useCallback(
    (doc: VaultDocument) => {
      Alert.alert('Hapus dokumen?', doc.name, [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => void remove(doc) },
      ]);
    },
    [remove],
  );

  const renderItem = useCallback<ListRenderItem<VaultDocument>>(
    ({ item }) => <VaultListItem doc={item} onPreview={preview} onRemove={confirmRemove} />,
    [preview, confirmRemove],
  );

  // Di-memo agar FlatList tidak menerima elemen baru di setiap render.
  const emptyComponent = useMemo(
    () => (
      <StateView
        icon="🗂️"
        title="Vault masih kosong"
        message="Simpan dokumen penting (KTP, surat, bukti) secara privat di perangkat ini."
        actionLabel={isAdding ? 'Memproses…' : 'Tambah dokumen pertama'}
        onAction={add}
      />
    ),
    [isAdding, add],
  );

  const showAddButton = !loadError && (isLoading || documents.length > 0);

  return (
    <ScreenPlaceholder
      title="Document Vault"
      constrainWidth
      description="Dokumen disimpan privat di penyimpanan aplikasi."
    >
      <View style={styles.actions}>
        <ErrorText message={error} />
        {showAddButton ? (
          <Button label="Tambah Dokumen" onPress={add} loading={isAdding} disabled={isLoading} />
        ) : null}
      </View>
      {isLoading ? (
        <View accessibilityLabel="Memuat dokumen" accessibilityState={{ busy: true }}>
          {SKELETON_ROWS.map((i) => (
            <VaultListItemSkeleton key={i} />
          ))}
        </View>
      ) : loadError ? (
        <StateView
          tone="error"
          icon="⚠️"
          title="Gagal memuat dokumen"
          message={loadError}
          actionLabel="Coba lagi"
          onAction={() => void reload()}
        />
      ) : (
        <FlatList
          data={documents}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListEmptyComponent={emptyComponent}
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          // Tanpa getItemLayout: tinggi item ikut skala font aksesibilitas.
        />
      )}
    </ScreenPlaceholder>
  );
}

const styles = StyleSheet.create({
  actions: { paddingHorizontal: 16, paddingBottom: 12 },
});
