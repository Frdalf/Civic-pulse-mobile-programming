// Milik Orang 1 — logika layar Vault (screen app/(tabs)/vault.tsx tetap tipis).
import { File } from 'expo-file-system';
import { useCallback, useEffect, useRef, useState } from 'react';

import { fileVault } from '@/services/fileVault';
import { useVaultStore } from '@/store';
import type { VaultDocument } from '@/types';

function toMessage(e: unknown, fallback: string): string {
  return e instanceof Error ? e.message : fallback;
}

export function useVault() {
  const documents = useVaultStore((s) => s.documents);
  const setDocuments = useVaultStore((s) => s.setDocuments);
  const addDocument = useVaultStore((s) => s.addDocument);
  const removeDocument = useVaultStore((s) => s.removeDocument);

  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  /** Error aksi (tambah/hapus/pratinjau) — data tetap tampil. */
  const [error, setError] = useState<string | null>(null);
  /** Error saat memuat daftar — layar menampilkan error state + "Coba lagi". */
  const [loadError, setLoadError] = useState<string | null>(null);
  // Mencegah setState setelah unmount (tidak ada subscription yang perlu dilepas).
  const mountedRef = useRef(true);

  // Hanya mengubah state SETELAH await, sehingga aman dipanggil dari effect.
  const load = useCallback(async () => {
    try {
      const docs = await fileVault.list();
      if (mountedRef.current) setDocuments(docs);
    } catch (e) {
      if (mountedRef.current) setLoadError(toMessage(e, 'Gagal memuat dokumen.'));
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  }, [setDocuments]);

  useEffect(() => {
    mountedRef.current = true;
    void load(); // isLoading sudah true dari state awal
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  /** Muat ulang setelah error (tombol "Coba lagi"). */
  const reload = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    await load();
  }, [load]);

  const add = useCallback(async () => {
    setError(null);
    setIsAdding(true);
    try {
      const picked = await File.pickFileAsync();
      if (picked.canceled) return;
      addDocument(await fileVault.save(picked.result.uri, picked.result.name));
    } catch (e) {
      setError(toMessage(e, 'Gagal menambah dokumen.'));
    } finally {
      setIsAdding(false);
    }
  }, [addDocument]);

  const remove = useCallback(
    async (doc: VaultDocument) => {
      setError(null);
      try {
        await fileVault.remove(doc);
        removeDocument(doc.id);
      } catch (e) {
        setError(toMessage(e, 'Gagal menghapus dokumen.'));
      }
    },
    [removeDocument],
  );

  const preview = useCallback(async (doc: VaultDocument) => {
    setError(null);
    try {
      const file = new File(doc.uri);
      if (!(await file.canPreview())) {
        setError('Jenis dokumen ini tidak dapat dipratinjau di perangkat.');
        return;
      }
      await file.preview();
    } catch (e) {
      setError(toMessage(e, 'Gagal membuka pratinjau.'));
    }
  }, []);

  return { documents, isLoading, isAdding, error, loadError, add, remove, preview, reload };
}
