import { CATEGORY_META } from '@/constants/categories';
import { colors, contrastRatio, readableTextOn } from '@/constants/colors';

const AA = 4.5;

describe('kontras warna (WCAG AA)', () => {
  it.each([
    ['text / background', colors.text, colors.background],
    ['textMuted / background', colors.textMuted, colors.background],
    ['textMuted / surface', colors.textMuted, colors.surface],
    ['primary / surface', colors.primary, colors.surface],
    ['primaryText / primary', colors.primaryText, colors.primary],
    ['primaryText / danger', colors.primaryText, colors.danger],
    ['danger / background', colors.danger, colors.background],
    ['warningText / background', colors.warningText, colors.background],
    ['text / warning', colors.text, colors.warning],
  ])('%s ≥ 4.5:1', (_name, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
  });

  it('teks chip aktif terbaca di semua warna kategori', () => {
    for (const { color } of Object.values(CATEGORY_META)) {
      expect(contrastRatio(readableTextOn(color), color)).toBeGreaterThanOrEqual(AA);
    }
  });
});
