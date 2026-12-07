// Milik Orang 1 — informasi tata letak responsif (rotasi & ukuran layar).
import { useWindowDimensions } from 'react-native';

/** Lebar maksimum konten form/teks agar baris tidak terlalu panjang di landscape/tablet. */
export const CONTENT_MAX_WIDTH = 720;

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  return {
    width,
    height,
    isLandscape,
    /** Jumlah kolom daftar laporan. */
    listColumns: isLandscape ? 2 : 1,
  };
}
