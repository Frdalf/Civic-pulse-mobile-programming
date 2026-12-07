import { render, screen, userEvent } from '@testing-library/react-native';
import { Alert } from 'react-native';

import CreateReportScreen from '../../app/(tabs)/create';
import { offlineQueue } from '@/services/offlineQueue';
import { insertReport, uploadReportPhoto } from '@/services/reports';
import { useAuthStore } from '@/store/useAuthStore';
import { useNetworkStore } from '@/store/useNetworkStore';
import { useReportStore } from '@/store/useReportStore';
import type { Report } from '@/types';

const LOCATION = { latitude: -7.9666, longitude: 112.6326 };

jest.mock('@/hooks/useLocationTracking', () => ({
  useLocationTracking: () => ({
    location: { latitude: -7.9666, longitude: 112.6326 },
    error: null,
    permission: 'granted',
  }),
}));
jest.mock('@/hooks/usePermission', () => ({
  usePermission: () => ({
    status: 'granted',
    canAskAgain: true,
    isPermanentlyDenied: false,
    explanation: { title: '', message: '', icon: '' },
    request: async () => true,
    openSettings: async () => {},
  }),
}));
jest.mock('@/services/reports', () => ({
  insertReport: jest.fn(),
  uploadReportPhoto: jest.fn(),
  fetchReports: jest.fn(),
}));
jest.mock('@/services/offlineQueue', () => ({ offlineQueue: { enqueue: jest.fn() } }));
jest.mock('@/services/camera', () => ({ capturePhoto: jest.fn() }));
jest.mock('@/services/watermark', () => ({ applyWatermark: jest.fn() }));
jest.mock('@/services/auth', () => ({}));
jest.mock('@/services/supabase', () => ({ isSupabaseConfigured: true }));

const mockedInsert = jest.mocked(insertReport);
const mockedUpload = jest.mocked(uploadReportPhoto);
const mockedEnqueue = jest.mocked(offlineQueue.enqueue);

const saved: Report = {
  id: 'srv-1',
  userId: 'u1',
  category: 'banjir',
  description: 'Genangan setinggi lutut di depan sekolah',
  photoUrl: null,
  location: LOCATION,
  status: 'baru',
  createdAt: '2026-12-07T03:00:00.000Z',
};

let alertSpy: jest.SpyInstance;

beforeEach(() => {
  mockedInsert.mockReset();
  mockedUpload.mockReset();
  mockedEnqueue.mockReset();
  alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  useAuthStore.setState({ user: { id: 'u1', email: 'warga@example.com' } });
  useNetworkStore.setState({ isOnline: true });
  useReportStore.setState({ reports: [] });
});

afterEach(() => alertSpy.mockRestore());

describe('Form lapor (integration)', () => {
  it('validasi: kirim tanpa kategori menampilkan error dan tidak memanggil service', async () => {
    const user = userEvent.setup();
    await render(<CreateReportScreen />);

    await user.press(screen.getByRole('button', { name: 'Kirim Laporan' }));

    expect(await screen.findByText('Pilih kategori laporan.')).toBeOnTheScreen();
    expect(mockedInsert).not.toHaveBeenCalled();
  });

  it('validasi: deskripsi kurang dari 10 karakter ditolak', async () => {
    const user = userEvent.setup();
    await render(<CreateReportScreen />);

    await user.press(screen.getByRole('radio', { name: 'Banjir' }));
    await user.type(screen.getByLabelText('Deskripsi'), 'pendek');
    await user.press(screen.getByRole('button', { name: 'Kirim Laporan' }));

    expect(await screen.findByText('Deskripsi minimal 10 karakter.')).toBeOnTheScreen();
    expect(mockedInsert).not.toHaveBeenCalled();
  });

  it('kirim data lengkap → insertReport dipanggil dengan data benar & laporan masuk store', async () => {
    mockedInsert.mockResolvedValue(saved);
    const user = userEvent.setup();
    await render(<CreateReportScreen />);

    await user.press(screen.getByRole('radio', { name: 'Banjir' }));
    expect(screen.getByRole('radio', { name: 'Banjir' })).toBeSelected();
    await user.type(screen.getByLabelText('Deskripsi'), saved.description);
    await user.press(screen.getByRole('button', { name: 'Kirim Laporan' }));

    expect(mockedInsert).toHaveBeenCalledWith(
      { userId: 'u1', category: 'banjir', description: saved.description, location: LOCATION },
      null,
    );
    expect(mockedUpload).not.toHaveBeenCalled(); // tanpa foto
    expect(useReportStore.getState().reports[0]).toEqual(saved);
    expect(alertSpy).toHaveBeenCalledWith('Terkirim', expect.any(String));
    // form dikosongkan
    expect(screen.getByLabelText('Deskripsi')).toHaveDisplayValue('');
  });

  it('offline → laporan diantrekan, bukan dikirim', async () => {
    useNetworkStore.setState({ isOnline: false });
    const user = userEvent.setup();
    await render(<CreateReportScreen />);

    await user.press(screen.getByRole('radio', { name: 'Banjir' }));
    await user.type(screen.getByLabelText('Deskripsi'), saved.description);
    await user.press(screen.getByRole('button', { name: 'Kirim Laporan' }));

    expect(mockedInsert).not.toHaveBeenCalled();
    expect(mockedEnqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'banjir',
        description: saved.description,
        photoUrl: null,
      }),
    );
    expect(alertSpy).toHaveBeenCalledWith('Disimpan offline', expect.any(String));
  });

  it('error server (bukan jaringan) ditampilkan dan TIDAK diantrekan', async () => {
    mockedInsert.mockRejectedValue(
      new Error('Gagal menyimpan laporan: new row violates row-level security policy'),
    );
    const user = userEvent.setup();
    await render(<CreateReportScreen />);

    await user.press(screen.getByRole('radio', { name: 'Banjir' }));
    await user.type(screen.getByLabelText('Deskripsi'), saved.description);
    await user.press(screen.getByRole('button', { name: 'Kirim Laporan' }));

    expect(await screen.findByText(/row-level security/)).toBeOnTheScreen();
    expect(mockedEnqueue).not.toHaveBeenCalled();
  });
});
