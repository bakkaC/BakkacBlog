/**
 * Vertical Chinese label on the open accordion arrow — settled position / size
 * per breakpoint. Percentages are relative to the arrow art's aspect-square box.
 */

export type AccordionTitleZhBreakpoint = 'mobile' | 'md' | 'lg';

export type AccordionTitleZhKnobs = {
  /** left % of the art box */
  leftPct: number;
  /** top % of the art box */
  topPct: number;
  /** Font size in rem. */
  fontSizeRem: number;
};

export type AccordionTitleZhByBreakpoint = Record<
  AccordionTitleZhBreakpoint,
  AccordionTitleZhKnobs
>;

/** Settled homepage values (mobile / md / lg). */
export const ACCORDION_TITLE_ZH: AccordionTitleZhByBreakpoint = {
  mobile: { leftPct: 80, topPct: 38, fontSizeRem: 1 },
  md: { leftPct: 80, topPct: 40, fontSizeRem: 1.5 },
  lg: { leftPct: 80, topPct: 38, fontSizeRem: 1.65 },
};
