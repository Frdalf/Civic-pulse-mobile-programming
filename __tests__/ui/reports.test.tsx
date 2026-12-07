import { act, render, screen, userEvent } from '@testing-library/react-native';

import ReportsScreen from '../../app/(tabs)/reports';
import { DEFAULT_REPORT_FILTER, useReportStore } from '@/store/useReportStore';
import type { Report } from '@/types';

// useReportFilter ASLI (RxJS debounceTime 300 ms) dipakai; hanya dependensi luar yang di-mock.
jest.mock('@/hooks/useLocationTracking', () => ({
  useLocationTracking: () => ({ location: null, error: null, permission: 'granted' }),
}));
jest.mock('@/services/reports', () => ({ searchReportIds: jest.fn(), fetchReports: jest.fn() }));
jest.mock('@/services/supabase', () => ({ isSupabaseConfigured: false }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() } }));

const report = (id: string, category: Report['category'], description: string): Report => ({
  id,
  userId: 'u1',
  category,
  description,
  photoUrl: null,
  location: { latitude: -7.97, longitude: 112.63 },
  status: 'baru',
  createdAt: '2026-12-07T00:00:00.000Z',
});

const REPORTS = [
  report('1', 'jalan_rusak', 'Lubang besar di Jl. Soekarno-Hatta'),
  report('2', 'lampu_mati', 'Lampu PJU mati di Jl. Veteran'),
  report('3', 'banjir', 'Genangan air di Jl. Galunggung'),
];

beforeEach(() => {
  jest.useFakeTimers();
  useReportStore.setState({
    reports: REPORTS,
    filter: DEFAULT_REPORT_FILTER,
    isLoading: false,
    error: null,
  });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Layar laporan (integration)', () => {
  it('merender semua laporan', async () => {
    await render(<ReportsScreen />);
    expect(screen.getByText('Lubang besar di Jl. Soekarno-Hatta')).toBeOnTheScreen();
    expect(screen.getByText('Lampu PJU mati di Jl. Veteran')).toBeOnTheScreen();
    expect(screen.getByText('Genangan air di Jl. Galunggung')).toBeOnTheScreen();
  });

  it('pencarian di-debounce 300 ms lalu memfilter hasil', async () => {
    const user = userEvent.setup();
    await render(<ReportsScreen />);

    await user.type(screen.getByLabelText('Cari laporan'), 'lampu');

    // Sebelum debounce selesai: belum terfilter.
    await act(async () => {
      jest.advanceTimersByTime(299);
    });
    expect(screen.getByText('Lubang besar di Jl. Soekarno-Hatta')).toBeOnTheScreen();

    // Setelah 300 ms: hanya yang cocok.
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.getByText('Lampu PJU mati di Jl. Veteran')).toBeOnTheScreen();
    expect(screen.queryByText('Lubang besar di Jl. Soekarno-Hatta')).not.toBeOnTheScreen();
    expect(screen.queryByText('Genangan air di Jl. Galunggung')).not.toBeOnTheScreen();
    expect(useReportStore.getState().filter.query).toBe('lampu');
  });

  it('chip kategori (checkbox) memfilter tanpa debounce', async () => {
    const user = userEvent.setup();
    await render(<ReportsScreen />);

    const chip = screen.getByRole('checkbox', { name: 'Banjir' });
    await user.press(chip);

    expect(chip).toBeChecked();
    expect(screen.getByText('Genangan air di Jl. Galunggung')).toBeOnTheScreen();
    expect(screen.queryByText('Lampu PJU mati di Jl. Veteran')).not.toBeOnTheScreen();
  });

  it('hasil kosong → "Tidak ada yang cocok", Reset filter mengembalikan semua', async () => {
    const user = userEvent.setup();
    await render(<ReportsScreen />);

    await user.type(screen.getByLabelText('Cari laporan'), 'zzz');
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(screen.getByText('Tidak ada yang cocok')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Reset filter' }));
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(screen.getByText('Lubang besar di Jl. Soekarno-Hatta')).toBeOnTheScreen();
    expect(screen.getByLabelText('Cari laporan')).toHaveDisplayValue('');
  });

  it('belum ada laporan → empty state dengan aksi buat laporan', async () => {
    useReportStore.setState({ reports: [] });
    await render(<ReportsScreen />);
    expect(screen.getByText('Belum ada laporan')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Buat laporan pertama' })).toBeOnTheScreen();
  });

  it('memuat tanpa data → skeleton (status busy)', async () => {
    useReportStore.setState({ reports: [], isLoading: true });
    await render(<ReportsScreen />);
    expect(screen.getByLabelText('Memuat laporan')).toBeBusy();
  });
});
