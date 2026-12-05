import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';

import { useProfileLabelTransform } from '../../lib/profile-label-transform';
import Noise from '../ui/Noise';
import {
  GRAY_STRIP_EXCERPT,
  GRAY_STRIP_RIGHT_FADE_REM,
  GRAY_STRIP_RIGHT_GUTTER_PX,
  grayStripFontStack,
} from './gray-strip-excerpt-knobs';
import { ProfileLabel } from './ProfileLabel';

type GrayStripColumnProps = {
  excerpt: string;
  activeKey: number | string;
  monthLabel: string;
  dayLabel: string;
  yearLabel: string;
  weekdayLabel: string;
  badgeFill: string;
  /** LG+ shows vertical copy. */
  showExcerpt: boolean;
};

type ExcerptLayout = {
  /** Mirrored inset left, before settled leftOffsetPx. */
  baseLeftPx: number;
  widthPx: number;
};

const findSheetElement = (from: HTMLElement): HTMLElement => {
  const sheet = from.closest('.profile-card-sheet');
  return sheet instanceof HTMLElement ? sheet : from;
};

/**
 * Mirror the label's left inset off the gray wash, then size the box so its
 * right edge sits inside the sheet (and viewport) with gutter + fade room.
 * A fixed `parent * 2.4` width pushed the mask off-screen on LG.
 */
const measureExcerptLayout = (
  gray: HTMLElement,
  label: Element,
  parent: HTMLElement,
  leftOffsetPx: number,
): ExcerptLayout | null => {
  const grayBox = gray.getBoundingClientRect();
  const labelBox = label.getBoundingClientRect();
  const parentBox = parent.getBoundingClientRect();
  if (grayBox.width < 1 || labelBox.width < 1 || parentBox.width < 1) return null;

  const insetPx = Math.max(0, labelBox.left - grayBox.left);
  const baseLeftPx = Math.max(0, labelBox.right + insetPx - parentBox.left);
  const leftViewport = parentBox.left + baseLeftPx + leftOffsetPx;

  const sheetBox = findSheetElement(parent).getBoundingClientRect();
  const rightLimit = Math.min(sheetBox.right, window.innerWidth) - GRAY_STRIP_RIGHT_GUTTER_PX;
  const widthPx = Math.max(8 * 16, rightLimit - leftViewport);

  return { baseLeftPx, widthPx };
};

export const GrayStripColumn = ({
  excerpt,
  activeKey,
  monthLabel,
  dayLabel,
  yearLabel,
  weekdayLabel,
  badgeFill,
  showExcerpt,
}: GrayStripColumnProps) => {
  const grayRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<SVGSVGElement>(null);
  const labelTransform = useProfileLabelTransform();
  const [layout, setLayout] = useState<ExcerptLayout | null>(null);

  const trimmed = excerpt.trim();
  const shouldRenderCopy = showExcerpt && trimmed.length > 0;
  const knobs = GRAY_STRIP_EXCERPT;
  const effectiveLeftPx = layout
    ? Math.max(0, layout.baseLeftPx + knobs.leftOffsetPx)
    : null;

  useLayoutEffect(() => {
    if (!shouldRenderCopy) {
      setLayout(null);
      return;
    }

    const sync = () => {
      const gray = grayRef.current;
      const label = labelRef.current;
      const parent = gray?.offsetParent instanceof HTMLElement ? gray.offsetParent : null;
      if (!gray || !label || !parent) return;
      const next = measureExcerptLayout(gray, label, parent, knobs.leftOffsetPx);
      if (!next) return;
      setLayout(prev => {
        if (
          prev &&
          Math.abs(prev.baseLeftPx - next.baseLeftPx) < 0.5 &&
          Math.abs(prev.widthPx - next.widthPx) < 0.5
        ) {
          return prev;
        }
        return next;
      });
    };

    sync();
    const ro = new ResizeObserver(sync);
    const parent = grayRef.current?.offsetParent;
    if (grayRef.current) ro.observe(grayRef.current);
    if (labelRef.current) ro.observe(labelRef.current);
    if (parent instanceof HTMLElement) {
      ro.observe(findSheetElement(parent));
    }
    window.addEventListener('resize', sync);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, [shouldRenderCopy, trimmed, activeKey, knobs.leftOffsetPx]);

  const copyStyle: CSSProperties = {
    writingMode: 'vertical-lr',
    fontFamily: grayStripFontStack(knobs.fontId),
    color: knobs.color,
    fontSize: `${knobs.fontSizeRem}rem`,
    lineHeight: knobs.lineHeight,
    letterSpacing: `${knobs.letterSpacingEm}em`,
  };

  return (
    <>
      {/*
        Gray length only: left edge at the open-ear fold's right edge
        (`--cut-size` on the sheet, minus sheet padding since this column
        starts in the content box). Labels stay on the 「博客」line.
      */}
      <div
        ref={grayRef}
        className="pointer-events-none absolute bottom-16 -left-12 h-20 w-[calc(100%+6rem)] bg-zinc-200 md:inset-y-0 md:left-[calc(var(--cut-size)-2.75rem)] md:h-auto md:w-[200vw] lg:left-[calc(var(--cut-size)-4.75rem)]"
      />
      <div
        className="pointer-events-none absolute bottom-8 -left-12 h-8 w-[calc(100%+6rem)] overflow-hidden bg-zinc-100/55 md:-bottom-10 md:left-[calc(var(--cut-size)-2.75rem)] md:h-10 md:w-[200vw] lg:-bottom-20 lg:left-[calc(var(--cut-size)-4.75rem)] lg:h-20"
        aria-hidden="true"
      >
        <Noise patternRefreshInterval={0} patternAlpha={18} className="mix-blend-multiply opacity-30" />
      </div>

      {shouldRenderCopy ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-[1] overflow-hidden"
          style={{
            left: effectiveLeftPx != null ? `${effectiveLeftPx}px` : undefined,
            width: layout ? `${layout.widthPx}px` : undefined,
            top: `calc(0.75rem + ${knobs.topOffsetPx}px)`,
            bottom: `calc(0.75rem + ${knobs.bottomOffsetPx}px)`,
            visibility: layout ? 'visible' : 'hidden',
            WebkitMaskImage: `linear-gradient(to right, #000 0%, #000 calc(100% - ${GRAY_STRIP_RIGHT_FADE_REM}rem), transparent 100%)`,
            maskImage: `linear-gradient(to right, #000 0%, #000 calc(100% - ${GRAY_STRIP_RIGHT_FADE_REM}rem), transparent 100%)`,
          }}
        >
          <p
            key={activeKey}
            className="h-full max-w-none transition-opacity duration-300"
            style={copyStyle}
          >
            {trimmed}
          </p>
        </div>
      ) : null}

      <div className="relative z-10 flex justify-center md:block p-8">
        <ProfileLabel
          ref={labelRef}
          monthLabel={monthLabel}
          dayLabel={dayLabel}
          yearLabel={yearLabel}
          weekdayLabel={weekdayLabel}
          badgeFill={badgeFill}
          transform={labelTransform}
          className="relative -top-7 -left-6 block h-20 w-76 max-w-full overflow-visible md:top-0 md:left-0 md:h-14 md:w-56 md:translate-x-9 lg:translate-x-12 lg:h-20 lg:w-full"
        />
      </div>
    </>
  );
};
