import { render, screen, userEvent } from '@testing-library/react-native';

import VaultScreen from '../../app/(tabs)/vault';
import { fileVault } from '@/services/fileVault';
import { useVaultStore } from '@/store/useVaultStore';

jest.mock('@/services/fileVault', () => ({
  fileVault: { list: jest.fn(), save: jest.fn(), remove: jest.fn() },
}));
jest.mock('expo-file-system', () => ({ File: { pickFileAsync: jest.fn() } }));

const mockedList = jest.mocked(fileVault.list);

beforeEach(() => {
  // Reset hanya mock milik test ini (resetAllMocks juga menghapus mock safe-area global).
  mockedList.mockReset();
  useVaultStore.setState({ documents: [] });
});

describe('Vault (integration)', () => {
  it('menampilkan empty state + tombol aksi saat belum ada dokumen', async () => {
    mockedList.mockResolvedValue([]);
    await render(<VaultScreen />);

    expect(await screen.findByText('Vault masih kosong')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tambah dokumen pertama' })).toBeOnTheScreen();
  });

  it('menampilkan dokumen dari fileVault.list()', async () => {
    mockedList.mockResolvedValue([
      {
        id: '1_ktp.pdf',
        name: 'ktp.pdf',
        uri: 'file:///vault/1_ktp.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 2048,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ]);
    await render(<VaultScreen />);

    expect(await screen.findByText('ktp.pdf')).toBeOnTheScreen();
    expect(screen.queryByText('Vault masih kosong')).not.toBeOnTheScreen();
  });

  it('error saat memuat → error state, "Coba lagi" memuat ulang', async () => {
    mockedList.mockRejectedValueOnce(new Error('Penyimpanan tidak dapat dibaca.'));
    mockedList.mockResolvedValueOnce([]);
    const user = userEvent.setup();
    await render(<VaultScreen />);

    expect(await screen.findByText('Gagal memuat dokumen')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Coba lagi' }));

    expect(await screen.findByText('Vault masih kosong')).toBeOnTheScreen();
    expect(mockedList).toHaveBeenCalledTimes(2);
  });
});
