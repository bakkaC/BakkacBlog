/**
 * Corner-bracket (直角框) insets. Defaults match Tailwind `*-6` (1.5rem).
 */

export type ProfileCornerKnobs = {
  /** Top-right bracket: inset from the right edge — rem. */
  topRightRight: number;
  /** Top-right bracket: inset from the top edge — rem. */
  topRightTop: number;
  /** Bottom-left bracket: inset from the left edge — rem. */
  bottomLeftLeft: number;
  /** Bottom-left bracket: inset from the bottom edge — rem. */
  bottomLeftBottom: number;
};

export const PROFILE_CORNER_DEFAULTS: ProfileCornerKnobs = {
  topRightRight: 1.5,
  topRightTop: 1.5,
  bottomLeftLeft: 1.5,
  bottomLeftBottom: 1.5,
};

/** Settled LG values. */
export const PROFILE_CORNER_LG: ProfileCornerKnobs = {
  topRightRight: 1.5,
  topRightTop: 1.5,
  bottomLeftLeft: 5.5,
  bottomLeftBottom: 1.5,
};
