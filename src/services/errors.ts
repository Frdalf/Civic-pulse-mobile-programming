import { isNetworkError } from '@/utils/network';

/** Pesan ramah untuk error jaringan. Mengandung kata "internet" sehingga
 *  isNetworkError() tetap mengenalinya (dipakai antrean offline). */
export const OFFLINE_MESSAGE = 'Tidak ada koneksi internet. Periksa jaringan Anda.';

/**
 * Bungkus error dari Supabase/SDK menjadi Error berbahasa Indonesia untuk ditampilkan ke user.
 * Error jaringan → pesan offline yang seragam; error lain → `<konteks>: <pesan asli>`.
 */
export function toServiceError(context: string, err: unknown): Error {
  const message = messageOf(err);
  if (isNetworkError(new Error(message))) return new Error(`${context}: ${OFFLINE_MESSAGE}`);
  return new Error(`${context}: ${message}`);
}

/** Error Supabase (PostgrestError/StorageError/AuthError) berbentuk objek `{ message }`. */
function messageOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const m = (err as { message: unknown }).message;
    if (typeof m === 'string') return m;
  }
  return String(err);
}
