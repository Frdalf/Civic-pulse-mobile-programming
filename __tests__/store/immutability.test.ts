// Unit test store: memastikan SEMUA action immutable (UDF) — referensi lama tidak berubah.
import { useNetworkStore } from '@/store/useNetworkStore';
import { DEFAULT_REPORT_FILTER, useReportStore } from '@/store/useReportStore';
import { useVaultStore } from '@/store/useVaultStore';
import type { Report, VaultDocument } from '@/types';

jest.mock('@/services/supabase', () => ({ isSupabaseConfigured: false }));
jest.mock('@/services/reports', () => ({ fetchReports: jest.fn() }));

const report = (id: string, o: Partial<Report> = {}): Report => ({
  id,
  userId: 'u1',
  category: 'jalan_rusak',
  description: 'lubang',
  photoUrl: null,
  location: { latitude: -7.97, longitude: 112.63 },
  status: 'baru',
  createdAt: '2026-12-01T00:00:00.000Z',
  ...o,
});

const doc = (id: string): VaultDocument => ({
  id,
  name: `${id}.pdf`,
  uri: `file:///vault/${id}.pdf`,
  mimeType: 'application/pdf',
  sizeBytes: 1024,
  createdAt: '2026-12-01T00:00:00.000Z',
});

describe('useReportStore — immutabilitas', () => {
  beforeEach(() => {
    useReportStore.setState({ reports: [], filter: DEFAULT_REPORT_FILTER });
  });

  it('upsertReport mengganti item ber-id sama tanpa memutasi array & objek lama', () => {
    const original = report('a', { status: 'baru' });
    useReportStore.getState().setReports([original, report('b')]);
    const before = useReportStore.getState().reports;

    useReportStore.getState().upsertReport(report('a', { status: 'diproses' }));
    const after = useReportStore.getState().reports;

    expect(after).not.toBe(before);
    expect(after).toHaveLength(2);
    expect(after.find((r) => r.id === 'a')?.status).toBe('diproses');
    // array & objek lama tidak tersentuh
    expect(before.find((r) => r.id === 'a')?.status).toBe('baru');
    expect(original.status).toBe('baru');
    // item lain tetap referensi yang sama (memo-friendly)
    expect(after.find((r) => r.id === 'b')).toBe(before.find((r) => r.id === 'b'));
  });

  it('setReports menyalin array input (mutasi input tidak bocor ke store)', () => {
    const input = [report('a')];
    useReportStore.getState().setReports(input);
    input.push(report('x'));
    expect(useReportStore.getState().reports).toHaveLength(1);
  });

  it('removeReport membuat array baru dan tidak mengubah array lama', () => {
    useReportStore.getState().setReports([report('a'), report('b')]);
    const before = useReportStore.getState().reports;
    useReportStore.getState().removeReport('a');
    expect(useReportStore.getState().reports.map((r) => r.id)).toEqual(['b']);
    expect(before.map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('setFilter parsial hanya mengubah field yang diberikan, objek filter baru', () => {
    const before = useReportStore.getState().filter;
    useReportStore.getState().setFilter({ categories: ['banjir'] });
    const after = useReportStore.getState().filter;
    expect(after).not.toBe(before);
    expect(after).toEqual({ ...DEFAULT_REPORT_FILTER, categories: ['banjir'] });
    expect(before.categories).toEqual([]);
  });
});

describe('useVaultStore', () => {
  beforeEach(() => useVaultStore.setState({ documents: [] }));

  it('addDocument menaruh dokumen baru di depan, immutable', () => {
    useVaultStore.getState().addDocument(doc('a'));
    const before = useVaultStore.getState().documents;
    useVaultStore.getState().addDocument(doc('b'));
    expect(useVaultStore.getState().documents.map((d) => d.id)).toEqual(['b', 'a']);
    expect(before.map((d) => d.id)).toEqual(['a']);
  });

  it('addDocument dengan id sama tidak menduplikasi', () => {
    useVaultStore.getState().addDocument(doc('a'));
    useVaultStore.getState().addDocument(doc('a'));
    expect(useVaultStore.getState().documents).toHaveLength(1);
  });

  it('removeDocument & setDocuments', () => {
    const input = [doc('a'), doc('b')];
    useVaultStore.getState().setDocuments(input);
    input.pop();
    expect(useVaultStore.getState().documents).toHaveLength(2);
    useVaultStore.getState().removeDocument('a');
    expect(useVaultStore.getState().documents.map((d) => d.id)).toEqual(['b']);
  });
});

describe('useNetworkStore', () => {
  it('default online, setOnline mengubah status', () => {
    expect(useNetworkStore.getState().isOnline).toBe(true);
    useNetworkStore.getState().setOnline(false);
    expect(useNetworkStore.getState().isOnline).toBe(false);
    useNetworkStore.getState().setOnline(true);
    expect(useNetworkStore.getState().isOnline).toBe(true);
  });
});
