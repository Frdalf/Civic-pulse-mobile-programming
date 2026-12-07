import { OFFLINE_MESSAGE, toServiceError } from '@/services/errors';
import { isNetworkError } from '@/utils/network';

describe('toServiceError', () => {
  it('error jaringan menjadi pesan offline berbahasa Indonesia', () => {
    const e = toServiceError(
      'Gagal memuat laporan',
      new Error('TypeError: Network request failed'),
    );
    expect(e.message).toBe(`Gagal memuat laporan: ${OFFLINE_MESSAGE}`);
    // tetap dikenali sebagai error jaringan oleh antrean offline
    expect(isNetworkError(e)).toBe(true);
  });

  it('mengenali error jaringan dari objek error Supabase { message }', () => {
    const e = toServiceError('Gagal memuat zona rawan', { message: 'Failed to fetch' });
    expect(e.message).toBe(`Gagal memuat zona rawan: ${OFFLINE_MESSAGE}`);
  });

  it('error lain tetap menyertakan pesan asli', () => {
    const e = toServiceError('Gagal menyimpan laporan', {
      message: 'new row violates row-level security policy',
    });
    expect(e.message).toBe('Gagal menyimpan laporan: new row violates row-level security policy');
    expect(isNetworkError(e)).toBe(false);
  });
});
