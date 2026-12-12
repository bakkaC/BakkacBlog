/**
 * Profile scene illustration placement knobs.
 * Outer-box translate (rem) — matches prior Tailwind translate-x defaults.
 */

export type ProfileIllustrationBreakpoint = 'mobile' | 'md' | 'lg';

export type ProfileIllustrationKnobs = {
  /** Outer box translateX — rem */
  offsetXRem: number;
};

export type ProfileIllustrationKnobsByBreakpoint = Record<
  ProfileIllustrationBreakpoint,
  ProfileIllustrationKnobs
>;

/**
 * Settled defaults:
 * mobile `translate-x-52` (13rem) / md `translate-x-60` (15rem) / lg `24rem`.
 * Vertical stays `translate-y-2` (0.5rem) in CSS.
 */
export const PROFILE_ILLUSTRATION_DEFAULTS: ProfileIllustrationKnobsByBreakpoint = {
  mobile: { offsetXRem: 13 },
  md: { offsetXRem: 15 },
  lg: { offsetXRem: 24 },
};

export type IllustrationKnobField = {
  key: keyof ProfileIllustrationKnobs;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
};

/**
 * Wide experimental range so the scene can slide well past the card edges.
 * Defaults sit mid-band (~13–24rem).
 */
export const PROFILE_ILLUSTRATION_FIELDS: IllustrationKnobField[] = [
  {
    key: 'offsetXRem',
    label: '插画 · 水平',
    min: -40,
    max: 80,
    step: 0.25,
    unit: 'rem',
  },
];

const STORAGE_KEY = 'bakkac:profile-illustration-knobs';

export function loadProfileIllustrationKnobs(): ProfileIllustrationKnobsByBreakpoint {
  if (typeof window === 'undefined') {
    return structuredClone(PROFILE_ILLUSTRATION_DEFAULTS);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(PROFILE_ILLUSTRATION_DEFAULTS);
    const parsed = JSON.parse(raw) as Partial<ProfileIllustrationKnobsByBreakpoint>;
    return {
      mobile: {
        ...PROFILE_ILLUSTRATION_DEFAULTS.mobile,
        ...parsed.mobile,
      },
      md: {
        ...PROFILE_ILLUSTRATION_DEFAULTS.md,
        ...parsed.md,
      },
      lg: {
        ...PROFILE_ILLUSTRATION_DEFAULTS.lg,
        ...parsed.lg,
      },
    };
  } catch {
    return structuredClone(PROFILE_ILLUSTRATION_DEFAULTS);
  }
}

export function saveProfileIllustrationKnobs(
  knobs: ProfileIllustrationKnobsByBreakpoint,
): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(knobs));
}

export function formatIllustrationKnobsForPaste(
  knobs: ProfileIllustrationKnobsByBreakpoint,
): string {
  return JSON.stringify(knobs, null, 2);
}
