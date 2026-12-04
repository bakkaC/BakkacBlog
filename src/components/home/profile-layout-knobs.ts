/**
 * ProfileCard typography / position knobs.
 * LG / MD locked; MOBILE is the active tuner target.
 */

export type ProfileLayoutKnobs = {
  /** Wordmark box — rem */
  markLeft: number;
  markTop: number;
  markWidth: number;
  /** Avatar diameter in SVG viewBox units */
  avatarSize: number;
  /** 「马鹿」group: translate in viewBox units, then scale */
  maluX: number;
  maluY: number;
  maluScale: number;
  /** Bio / links block — rem */
  bioLeft: number;
  bioTop: number;
  /** Single-column (< lg) in-flow bottom margin (rem). Unused on lg+. */
  bioBottom: number;
  bioWidth: number;
  bioMaxWidth: number;
  bioFontSize: number;
  bioLineHeight: number;
  linksFontSize: number;
};

/** Settled lg+ desktop two-column values. */
export const PROFILE_LAYOUT_LG: ProfileLayoutKnobs = {
  markLeft: 8.25,
  markTop: 1,
  markWidth: 15,
  avatarSize: 14,
  maluX: 11,
  maluY: 8.25,
  maluScale: 0.86,
  bioLeft: 8.25,
  bioTop: 8.25,
  bioBottom: 0,
  bioWidth: 15,
  bioMaxWidth: 15,
  bioFontSize: 0.875,
  bioLineHeight: 1.5,
  linksFontSize: 10,
};

/** Settled md (768px–1023px) single-column tablet values. */
export const PROFILE_LAYOUT_MD: ProfileLayoutKnobs = {
  markLeft: 6.25,
  markTop: 0.875,
  markWidth: 11.25,
  avatarSize: 13.5,
  maluX: 11.5,
  maluY: 7.75,
  maluScale: 0.82,
  bioLeft: 0,
  bioTop: -3.25,
  bioBottom: 2,
  bioWidth: 26,
  bioMaxWidth: 26,
  bioFontSize: 0.875,
  bioLineHeight: 1.45,
  linksFontSize: 11,
};

/**
 * Mobile (< md) starting point — matches prior Tailwind
 * `left-22 top-4 w-60` + `-mt-10 mb-20` bio + `text-xs` / `text-[10px]` links,
 * with wordmark SVG seeded from md metrics.
 */
/** Settled mobile (<768px) single-column values. */
export const PROFILE_LAYOUT_MOBILE: ProfileLayoutKnobs = {
  markLeft: 5.5,
  markTop: 0.75,
  markWidth: 9.375,
  avatarSize: 14,
  maluX: 12,
  maluY: 8,
  maluScale: 0.82,
  bioLeft: 0,
  bioTop: -4,
  bioBottom: 1.5,
  bioWidth: 20,
  bioMaxWidth: 20,
  bioFontSize: 0.8,
  bioLineHeight: 1.25,
  linksFontSize: 10,
};

/** Tuner defaults / reset target = mobile. */
export const PROFILE_LAYOUT_DEFAULTS = PROFILE_LAYOUT_MOBILE;

export const PROFILE_LAYOUT_STORAGE_KEY = 'bakkac:profile-layout-knobs-mobile';

export type KnobField = {
  key: keyof ProfileLayoutKnobs;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  group?: 'position' | 'type';
};

export const PROFILE_LAYOUT_FIELDS: KnobField[] = [
  { key: 'markLeft', label: '标题 · 左', min: 0, max: 12, step: 0.25, unit: 'rem', group: 'position' },
  { key: 'markTop', label: '标题 · 上', min: 0, max: 6, step: 0.25, unit: 'rem', group: 'position' },
  { key: 'markWidth', label: '标题 · 宽', min: 6, max: 24, step: 0.25, unit: 'rem', group: 'position' },
  { key: 'avatarSize', label: '头像 · 直径', min: 6, max: 28, step: 0.5, unit: 'vb', group: 'position' },
  { key: 'maluX', label: '马鹿 · 左右', min: 0, max: 60, step: 0.5, unit: 'vb', group: 'position' },
  { key: 'maluY', label: '马鹿 · 上下', min: 0, max: 24, step: 0.25, unit: 'vb', group: 'position' },
  { key: 'maluScale', label: '马鹿 · 字号', min: 0.4, max: 1.8, step: 0.02, unit: '×', group: 'type' },
  { key: 'bioTop', label: '简介 · 上边距', min: -6, max: 4, step: 0.25, unit: 'rem', group: 'position' },
  { key: 'bioBottom', label: '简介 · 下边距', min: 0, max: 10, step: 0.25, unit: 'rem', group: 'position' },
  { key: 'bioMaxWidth', label: '简介 · 段落宽', min: 8, max: 24, step: 0.25, unit: 'rem', group: 'position' },
  { key: 'bioFontSize', label: '简介 · 字号', min: 0.625, max: 1.25, step: 0.025, unit: 'rem', group: 'type' },
  { key: 'bioLineHeight', label: '简介 · 行高', min: 1, max: 2, step: 0.05, unit: 'rem', group: 'type' },
  { key: 'linksFontSize', label: '链接 · 字号', min: 8, max: 14, step: 0.5, unit: 'px', group: 'type' },
];

export function loadProfileLayoutKnobs(): ProfileLayoutKnobs {
  if (typeof window === 'undefined') return { ...PROFILE_LAYOUT_MOBILE };
  try {
    const raw = window.localStorage.getItem(PROFILE_LAYOUT_STORAGE_KEY);
    if (!raw) return { ...PROFILE_LAYOUT_MOBILE };
    return { ...PROFILE_LAYOUT_MOBILE, ...JSON.parse(raw) };
  } catch {
    return { ...PROFILE_LAYOUT_MOBILE };
  }
}

export function saveProfileLayoutKnobs(knobs: ProfileLayoutKnobs): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(PROFILE_LAYOUT_STORAGE_KEY, JSON.stringify(knobs));
}

export function formatKnobsForPaste(knobs: ProfileLayoutKnobs): string {
  return JSON.stringify(knobs, null, 2);
}
