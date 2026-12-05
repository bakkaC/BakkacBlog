/**
 * Settled offsets for the profile card frame, per breakpoint.
 * Base heights are the accordion row's Tailwind sizes; the knobs add to them.
 * LG also stores absolute panel widths (rem) for layout experiments.
 */

export type ProfileFrameBreakpoint = 'lg' | 'md' | 'mobile';

/** Accordion panel height that currently sizes the card, in rem. */
export const PROFILE_FRAME_BASE_HEIGHT: Record<ProfileFrameBreakpoint, number> = {
  lg: 35,
  md: 30,
  mobile: 17.5,
};

/** Open-panel width that matches `lg:w-100` / `md:w-88` / `w-[16rem]`. */
export const PROFILE_FRAME_BASE_ACTIVE_WIDTH: Record<ProfileFrameBreakpoint, number> = {
  lg: 25,
  md: 22,
  mobile: 16,
};

/** Collapsed-panel width that matches `lg:w-15` / `md:w-16` / `w-12`. */
export const PROFILE_FRAME_BASE_COLLAPSED_WIDTH: Record<ProfileFrameBreakpoint, number> = {
  lg: 3.75,
  md: 4,
  mobile: 3,
};

export type ProfileFrameKnobs = {
  /** Added to the white card's layout height — rem. Does not resize the panels. */
  heightOffset: number;
  /** Added to the accordion panel height — rem. */
  accordionHeight: number;
  /** Open panel width — rem (absolute). */
  activeWidth: number;
  /** Collapsed panel width — rem (absolute). */
  collapsedWidth: number;
  /** Accordion group shift. Positive moves right — rem. */
  accordionX: number;
  /** Accordion group shift. Positive moves down — rem. */
  accordionY: number;
};

export const PROFILE_FRAME_KNOBS: Record<ProfileFrameBreakpoint, ProfileFrameKnobs> = {
  lg: {
    heightOffset: 0,
    accordionHeight: -5,
    activeWidth: 20,
    collapsedWidth: 3.75,
    accordionX: 1.25,
    accordionY: -1.25,
  },
  md: {
    heightOffset: 0,
    accordionHeight: -4.5,
    activeWidth: PROFILE_FRAME_BASE_ACTIVE_WIDTH.md,
    collapsedWidth: PROFILE_FRAME_BASE_COLLAPSED_WIDTH.md,
    accordionX: 0.5,
    accordionY: 0,
  },
  mobile: {
    heightOffset: 0,
    accordionHeight: 0,
    activeWidth: PROFILE_FRAME_BASE_ACTIVE_WIDTH.mobile,
    collapsedWidth: PROFILE_FRAME_BASE_COLLAPSED_WIDTH.mobile,
    accordionX: 0,
    accordionY: 0,
  },
};
