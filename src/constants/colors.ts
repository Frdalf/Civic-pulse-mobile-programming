// Semua pasangan teks/latar di sini lolos WCAG AA (≥ 4.5:1). Lihat docs/audit-checklist.md.
export const colors = {
  primary: '#0B6E4F', // putih di atasnya 6.25:1
  primaryText: '#FFFFFF',
  background: '#F6F8F7',
  surface: '#FFFFFF',
  text: '#1B1F1D', // 15.6:1 di background
  textMuted: '#5C6661', // 5.58:1 di background
  border: '#DCE3DF',
  danger: '#C62828', // 5.27:1 di background
  /** Latar banner peringatan (teks di atasnya: colors.text, 6.38:1). */
  warning: '#E08E0B',
  /** Teks peringatan di atas latar terang (5.93:1). colors.warning hanya 2.45:1. */
  warningText: '#8A5300',
} as const;

const DARK_TEXT = colors.text;
const LIGHT_TEXT = '#FFFFFF';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rasio kontras WCAG antara dua warna hex (#RRGGBB). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Warna teks (putih atau gelap) dengan kontras tertinggi di atas `background`.
 * Contoh: chip "Lampu Mati" kuning → teks gelap (8.45:1), bukan putih (1.97:1).
 */
export function readableTextOn(background: string): string {
  return contrastRatio(LIGHT_TEXT, background) >= contrastRatio(DARK_TEXT, background)
    ? LIGHT_TEXT
    : DARK_TEXT;
}
