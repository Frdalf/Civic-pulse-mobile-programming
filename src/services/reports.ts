import { File } from 'expo-file-system';

import { STORAGE_BUCKET_REPORT_PHOTOS } from '@/constants/config';
import type { Report } from '@/types';

import { toServiceError } from './errors';
import { getSupabase, toReport, toReportInsert, type DbReportRow } from './supabase';

export type NewReport = Pick<Report, 'userId' | 'category' | 'description' | 'location'>;

/**
 * Upload foto (sudah ber-watermark) ke bucket `report-photos`.
 * Path `<userId>/<timestamp>.jpg` sesuai policy storage (folder = auth.uid()).
 * @returns URL publik foto.
 */
export async function uploadReportPhoto(localUri: string, userId: string): Promise<string> {
  let bytes: ArrayBuffer;
  try {
    bytes = await new File(localUri).arrayBuffer();
  } catch {
    throw new Error('Foto laporan tidak dapat dibaca dari perangkat. Ambil ulang foto.');
  }
  const path = `${userId}/${Date.now()}.jpg`;
  const storage = getSupabase().storage.from(STORAGE_BUCKET_REPORT_PHOTOS);
  const { error } = await storage.upload(path, bytes, { contentType: 'image/jpeg' });
  if (error) throw toServiceError('Gagal mengunggah foto', error);
  return storage.getPublicUrl(path).data.publicUrl;
}

/** Insert laporan ke tabel `reports` dan kembalikan hasil yang sudah dipetakan. */
export async function insertReport(r: NewReport, photoUrl: string | null): Promise<Report> {
  const { data, error } = await getSupabase()
    .from('reports')
    .insert(toReportInsert({ ...r, photoUrl }))
    .select()
    .single<DbReportRow>();
  if (error) throw toServiceError('Gagal menyimpan laporan', error);
  return toReport(data);
}

/** Ambil laporan terbaru dari tabel `reports` (urut terbaru dulu). */
export async function fetchReports(limit = 200): Promise<Report[]> {
  const { data, error } = await getSupabase()
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
    .returns<DbReportRow[]>();
  if (error) throw toServiceError('Gagal memuat laporan', error);
  return data.map(toReport);
}

/**
 * Cari id laporan yang deskripsinya cocok dengan `query` (server-side, case-insensitive).
 * Dipakai useReportFilter di dalam `switchMap` — permintaan lama otomatis diabaikan.
 */
export async function searchReportIds(query: string, signal?: AbortSignal): Promise<string[]> {
  const escaped = query.replace(/[%_\\]/g, (c) => `\\${c}`);
  let req = getSupabase()
    .from('reports')
    .select('id')
    .ilike('description', `%${escaped}%`)
    .limit(500);
  if (signal) req = req.abortSignal(signal);
  const { data, error } = await req.returns<{ id: string }[]>();
  if (error) throw toServiceError('Gagal mencari laporan', error);
  return data.map((r) => r.id);
}
