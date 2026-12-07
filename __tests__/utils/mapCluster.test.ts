import type { Report } from '@/types';
import {
  clusterReports,
  isInRegion,
  type MapRegion,
} from '@/utils/mapCluster';

function makeReport(id: string, latitude: number, longitude: number): Report {
  return {
    id,
    userId: 'u1',
    category: 'jalan_rusak',
    description: `Laporan ${id}`,
    photoUrl: null,
    location: { latitude, longitude },
    status: 'baru',
    createdAt: '2026-11-20T00:00:00.000Z',
  };
}

const MALANG_REGION: MapRegion = {
  latitude: -7.9666,
  longitude: 112.6326,
  latitudeDelta: 0.1,
  longitudeDelta: 0.1,
};

describe('mapCluster utils', () => {
  it('menyaring koordinat di dalam dan luar viewport dengan margin', () => {
    expect(isInRegion({ latitude: -7.9666, longitude: 112.6326 }, MALANG_REGION)).toBe(true);
    // Jauh di luar Kota Malang (Surabaya)
    expect(isInRegion({ latitude: -7.2575, longitude: 112.7521 }, MALANG_REGION)).toBe(false);
  });

  it('menggabungkan laporan berdekatan menjadi cluster saat zoom jauh', () => {
    const reports = [
      makeReport('r1', -7.9666, 112.6326),
      makeReport('r2', -7.9668, 112.6328),
      makeReport('r3', -7.99, 112.61), // sel berbeda
    ];

    const result = clusterReports(reports, MALANG_REGION);
    expect(result.totalInViewport).toBe(3);
    expect(result.isCapped).toBe(false);

    const cluster = result.items.find((i) => i.type === 'cluster');
    const single = result.items.find((i) => i.type === 'report');

    expect(cluster).toBeDefined();
    expect(cluster?.type === 'cluster' && cluster.count).toBe(2);
    expect(single).toBeDefined();
    expect(single?.type === 'report' && single.report.id).toBe('r3');
  });

  it('menampilkan marker individual tanpa cluster saat zoom dekat', () => {
    const closeRegion: MapRegion = {
      latitude: -7.9666,
      longitude: 112.6326,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };
    const reports = [
      makeReport('r1', -7.9666, 112.6326),
      makeReport('r2', -7.9668, 112.6328),
    ];

    const result = clusterReports(reports, closeRegion);
    expect(result.items).toHaveLength(2);
    expect(result.items.every((i) => i.type === 'report')).toBe(true);
  });

  it('membatasi jumlah marker sesuai maxMarkers dan memprioritaskan yang terdekat ke pusat', () => {
    const closeRegion: MapRegion = {
      latitude: -7.9666,
      longitude: 112.6326,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };
    const reports = [
      makeReport('far', -7.971, 112.637),
      makeReport('near', -7.9667, 112.6327),
      makeReport('mid', -7.968, 112.634),
    ];

    const result = clusterReports(reports, closeRegion, { maxMarkers: 2 });
    expect(result.isCapped).toBe(true);
    expect(result.items).toHaveLength(2);
    expect(result.items.map((i) => i.id)).toEqual(['near', 'mid']);
  });

  it('mengembalikan array kosong jika tidak ada laporan', () => {
    const result = clusterReports([], MALANG_REGION);
    expect(result).toEqual({ items: [], totalInViewport: 0, isCapped: false });
  });
});
