/**
 * ProfileCard typography / position knobs.
 * LG / MD / mobile settled values.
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
  /** Mobile in-flow bottom margin (rem). Unused on md/lg. */
  bioBottom: number;
  bioWidth: number;
  bioMaxWidth: number;
  bioFontSize: number;
  bioLineHeight: number;
  /** Gap between intro paragraph and the list — rem */
  listGap: number;
  /** Gap between list items — rem */
  listItemGap: number;
  /** List left indent (bullet gutter) — rem */
  listIndent: number;
  /** Gap between the bio block and the first link row — rem */
  blockGap: number;
  /** Gap between GitHub and email rows — rem */
  linksGap: number;
  linksFontSize: number;
};

/** PostMark viewBox floor. Circle sits this many units in from the SVG origin. */
export const PROFILE_MARK_VIEW_MIN_W = 64;
export const PROFILE_MARK_VIEW_MIN_H = 22;
export const PROFILE_AVATAR_VIEWBOX_INSET = 0.5;

export function profileMarkViewBox(
  layout: Pick<ProfileLayoutKnobs, 'avatarSize' | 'maluX' | 'maluY'>,
): { width: number; height: number } {
  return {
    width: Math.max(PROFILE_MARK_VIEW_MIN_W, layout.maluX + 42),
    height: Math.max(PROFILE_MARK_VIEW_MIN_H, layout.avatarSize + 1, layout.maluY + 12),
  };
}

/** Left tangent of the avatar circle, in rem from the sheet padding edge. */
export function profileAvatarLeftRem(
  layout: Pick<ProfileLayoutKnobs, 'markLeft' | 'markWidth' | 'maluX'>,
): number {
  const viewW = Math.max(PROFILE_MARK_VIEW_MIN_W, layout.maluX + 42);
  return layout.markLeft + (PROFILE_AVATAR_VIEWBOX_INSET / viewW) * layout.markWidth;
}

function withBioOnAvatarLeft<T extends Omit<ProfileLayoutKnobs, 'bioLeft'>>(
  layout: T,
): T & Pick<ProfileLayoutKnobs, 'bioLeft'> {
  return { ...layout, bioLeft: profileAvatarLeftRem(layout) };
}

/** Settled lg values. Bio left edge sits on the avatar's left tangent. */
export const PROFILE_LAYOUT_LG: ProfileLayoutKnobs = withBioOnAvatarLeft({
  markLeft: 8.75,
  markTop: 1,
  markWidth: 24,
  avatarSize: 14,
  maluX: 11,
  maluY: 8.25,
  maluScale: 0.86,
  bioTop: 8.5,
  bioBottom: 0,
  bioWidth: 23.25,
  bioMaxWidth: 20,
  bioFontSize: 0.9,
  bioLineHeight: 1.5,
  listGap: 1.625,
  listItemGap: 0.25,
  listIndent: 1,
  blockGap: 2,
  linksGap: 0.5,
  linksFontSize: 11,
});

/** Settled md values. Bio left edge sits on the avatar's left tangent. */
export const PROFILE_LAYOUT_MD: ProfileLayoutKnobs = withBioOnAvatarLeft({
  markLeft: 6.75,
  markTop: 0.75,
  markWidth: 24,
  avatarSize: 9.5,
  maluX: 7.5,
  maluY: 5.75,
  maluScale: 0.66,
  bioTop: 6.5,
  bioBottom: 0,
  bioWidth: 21.5,
  bioMaxWidth: 15,
  bioFontSize: 0.8,
  bioLineHeight: 1.35,
  listGap: 1.25,
  listItemGap: 0.125,
  listIndent: 1,
  blockGap: 2,
  linksGap: 0.5,
  linksFontSize: 10,
});

/**
 * Mobile (< md) starting point — matches prior Tailwind
 * `left-22 top-4 w-60` + `-mt-10 mb-20` bio + `text-xs` / `text-[10px]` links,
 * with wordmark SVG seeded from md metrics.
 */
/** Settled mobile values. */
export const PROFILE_LAYOUT_MOBILE: ProfileLayoutKnobs = {
  markLeft: 5.5,
  markTop: 0.75,
  markWidth: 15,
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
  listGap: 0.75,
  listItemGap: 0.125,
  listIndent: 1,
  blockGap: 1,
  linksGap: 0.5,
  linksFontSize: 10,
};

/** Fallback metrics for components rendered without an explicit layout. */
export const PROFILE_LAYOUT_DEFAULTS = PROFILE_LAYOUT_MOBILE;
