/**
 * Settled ambient gray-strip vertical copy — typography + layout nudge.
 */

export type GrayStripFontId =
  | 'system-sans'
  | 'song'
  | 'kai'
  | 'outfit-cjk'
  | 'mono-song';

export type GrayStripExcerptKnobs = {
  fontId: GrayStripFontId;
  /** CSS color for the vertical copy (supports alpha). */
  color: string;
  /** Font size in rem. */
  fontSizeRem: number;
  /** Unitless line-height (column advance for vertical-lr). */
  lineHeight: number;
  /** Letter-spacing in em. */
  letterSpacingEm: number;
  /**
   * Nudge from the mirrored label inset (px). Negative pulls left toward the
   * date badge; positive pushes right under the accordion.
   */
  leftOffsetPx: number;
  /** Extra top inset on the excerpt box (px; positive moves copy down). */
  topOffsetPx: number;
  /** Extra bottom inset on the excerpt box (px; positive shrinks from bottom). */
  bottomOffsetPx: number;
};

const GRAY_STRIP_FONT_STACKS: Record<GrayStripFontId, string> = {
  'system-sans':
    '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
  song: '"Songti SC", "STSong", "Noto Serif CJK SC", "SimSun", serif',
  kai: '"Kaiti SC", "STKaiti", "KaiTi", serif',
  'outfit-cjk':
    '"Outfit", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  'mono-song':
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Songti SC", "SimSun", monospace',
};

/** Tuned on LG homepage (mono + Songti, stone ink, +48px after mirrored inset). */
export const GRAY_STRIP_EXCERPT: GrayStripExcerptKnobs = {
  fontId: 'mono-song',
  color: 'rgb(87 83 78 / 1)',
  fontSizeRem: 0.64,
  lineHeight: 1.6,
  letterSpacingEm: 0.04,
  leftOffsetPx: 48,
  topOffsetPx: 0,
  bottomOffsetPx: 0,
};

/**
 * Keep the last columns from kissing the sheet/viewport edge on LG: solid
 * gutter, then a soft mask fade inside the excerpt box.
 */
export const GRAY_STRIP_RIGHT_GUTTER_PX = 20;
export const GRAY_STRIP_RIGHT_FADE_REM = 2.25;

export const grayStripFontStack = (fontId: GrayStripFontId): string =>
  GRAY_STRIP_FONT_STACKS[fontId];
