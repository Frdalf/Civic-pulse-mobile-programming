import { MALANG_DISASTER_ZONES } from '@/constants/dummyZones';
import { fetchZones } from '@/services/zones';
import { useZoneStore } from '@/store/useZoneStore';
import type { DisasterZone } from '@/types';

jest.mock('@/services/supabase', () => ({ isSupabaseConfigured: true }));
jest.mock('@/services/zones', () => ({ fetchZones: jest.fn() }));

const mockedFetch = jest.mocked(fetchZones);
const zone: DisasterZone = {
  id: 'z-remote',
  name: 'Zona Server',
  type: 'banjir',
  center: { latitude: -7.97, longitude: 112.63 },
  radiusMeters: 300,
  riskLevel: 'tinggi',
};

beforeEach(() => {
  jest.resetAllMocks();
  useZoneStore.setState({ zones: [], activeZoneIds: [], zonesError: null });
});

describe('useZoneStore', () => {
  it('setZones & setActiveZones menyalin array (immutable)', () => {
    const zones = [zone];
    const ids = ['z-remote'];
    useZoneStore.getState().setZones(zones);
    useZoneStore.getState().setActiveZones(ids);
    zones.pop();
    ids.pop();
    expect(useZoneStore.getState().zones).toHaveLength(1);
    expect(useZoneStore.getState().activeZoneIds).toEqual(['z-remote']);
  });

  it('loadZones memakai data server bila berhasil', async () => {
    mockedFetch.mockResolvedValue([zone]);
    await useZoneStore.getState().loadZones();
    expect(useZoneStore.getState()).toMatchObject({ zones: [zone], zonesError: null });
  });

  it('loadZones jatuh ke data cadangan bila server kosong', async () => {
    mockedFetch.mockResolvedValue([]);
    await useZoneStore.getState().loadZones();
    expect(useZoneStore.getState().zones).toBe(MALANG_DISASTER_ZONES);
  });

  it('loadZones tidak reject; simpan error & pakai cadangan bila gagal', async () => {
    mockedFetch.mockRejectedValue(new Error('Gagal memuat zona rawan: offline'));
    await expect(useZoneStore.getState().loadZones()).resolves.toBeUndefined();
    expect(useZoneStore.getState()).toMatchObject({
      zones: MALANG_DISASTER_ZONES,
      zonesError: 'Gagal memuat zona rawan: offline',
    });
  });
});
