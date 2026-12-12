import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type TransitionEvent,
} from 'react';

import { BOOT_READY, BOOT_STAGE_ARMED } from '../../lib/boot-veil';
import { withBase } from '../../lib/site-taxonomy';
import Noise from '../ui/Noise';
import type { HomeAccordionLatestByCollection } from './types';
import { ACCORDION_TITLE_ZH } from './accordion-title-zh-knobs';
import { GrayStripColumn } from './GrayStripExcerpt';
import { ProfileIllustration } from './ProfileIllustration';
import { ProfileIllustrationTuner } from './ProfileIllustrationTuner';

import { PostMark } from './PostMark';
import {
  PROFILE_FRAME_BASE_HEIGHT,
  PROFILE_FRAME_KNOBS,
  type ProfileFrameBreakpoint,
} from './profile-card-frame';
import { PROFILE_CORNER_DEFAULTS, PROFILE_CORNER_LG } from './profile-card-corners';
import {
  PROFILE_ILLUSTRATION_DEFAULTS,
  loadProfileIllustrationKnobs,
  saveProfileIllustrationKnobs,
  type ProfileIllustrationBreakpoint,
  type ProfileIllustrationKnobsByBreakpoint,
} from './profile-illustration-knobs';
import { PROFILE_LAYOUT_LG, PROFILE_LAYOUT_MD, PROFILE_LAYOUT_MOBILE, type ProfileLayoutKnobs } from './profile-layout-knobs';

/** Physics text only arms after unfold — keep matter-js off the first paint. */
const FallingText = lazy(() => import('../FallingText'));

function signalStageArmed(): void {
  document.documentElement.dataset.bootStageArmed = '1';
  document.dispatchEvent(new CustomEvent(BOOT_STAGE_ARMED));
}

function waitForBootReady(): Promise<void> {
  const veil = document.querySelector<HTMLElement>('.boot-veil');
  if (!veil || veil.dataset.bootVeilState === 'done') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    document.addEventListener(BOOT_READY, () => resolve(), { once: true });
  });
}

/**
 * Uniform visual scale for the whole card (fonts, art, gaps, hit targets).
 * Keep desktop at 1 — non-1 `transform: scale` subpixel-rasters type and
 * makes accordion labels look soft. Prefer tighter padding/width if the card
 * ever needs to feel smaller again.
 */
const PROFILE_CARD_SCALE_DESKTOP = 1;
const PROFILE_CARD_SCALE_MOBILE = 1;
/** Matches Tailwind `md`. */
const PROFILE_CARD_SCALE_MQ = '(min-width: 768px)';
/** Matches Tailwind `lg`. */
const PROFILE_CARD_LG_MQ = '(min-width: 1024px)';
/** Mobile flip back — a hair darker than page paper (#f4f4f4), lighter than zinc-200. */
const PROFILE_CARD_MOBILE_BACK = '#f1f1f3';
/** Live profile card tilt (clockwise). */
const PROFILE_CARD_TILT_DEG = 1;
/** Gray underlay tilt (counter-clockwise) — a bit more than the live card. */
const PROFILE_UNDERLAY_TILT_DEG = 3;
/**
 * Room for the tilt AABB so rotated corners are not clipped by the height
 * shell. Sized for the larger underlay angle.
 */
const PROFILE_CARD_TILT_PAD_PX = 36;

interface ProfileCardProps {
  baseUrl: string;
  accordionLatest: HomeAccordionLatestByCollection;
  onFoldChange?: (folded: boolean) => void;
  /**
   * `backdrop` renders a frozen open desktop sheet for the ambient bloom —
   * no boot intro, no fold UI, no physics, no conflicting ids.
   */
  variant?: 'live' | 'backdrop';
  /** Controlled accordion index; when set, the bloom can mirror the live card. */
  activeIndex?: number;
  onActiveIndexChange?: (index: number) => void;
}

/**
 * The colour-changing accent lives only on the `BLOG` badge: a full-bleed
 * colour band gave the card a strong contrast but broke its coordination, and
 * the same hue on a patch this small reads as an intentional highlight. The fill
 * keeps the open accordion's own hue and chroma, so the black lettering stays
 * legible on all three. Stated in `oklch` because lightness is the knob each
 * hue needs its own value for: yellow reads darker than red or blue at the same
 * number, so it carries an override.
 */
const ACCENT_TINT_LIGHTNESS = '68%';
/** Yellow reads a step darker than the other two at the same lightness. */
const ACCENT_TINT_LIGHTNESS_YELLOW = '78%';
const accentTint = (tint: { hue: string; chroma: string; lightness?: string }) =>
  `oklch(${tint.lightness ?? ACCENT_TINT_LIGHTNESS} ${tint.chroma} ${tint.hue})`;

/** Poster bleed type — same hue as the badge, slightly denser than the badge. */
const ACCENT_TYPE_LIGHTNESS = '62%';
const ACCENT_TYPE_LIGHTNESS_YELLOW = '78%';
const accentTypeTint = (tint: { hue: string; chroma: string; lightness?: string }) =>
  `oklch(${
    tint.lightness === ACCENT_TINT_LIGHTNESS_YELLOW
      ? ACCENT_TYPE_LIGHTNESS_YELLOW
      : ACCENT_TYPE_LIGHTNESS
  } ${tint.chroma} ${tint.hue})`;

/**
 * One shared wash keeps every panel's brush language identical. The PNG already
 * carries its own transparency, so it is composited directly over the tint.
 */
const BRUSH_WASH_URL = `${import.meta.env.BASE_URL}vectors/brushfootage.png`;

/**
 * Fakes a paperclip clamped onto the panel's top edge: the back wires are
 * omitted below the rim so the rectangle appears to cut through the loop.
 */
function AccordionPaperclip({ clipId }: { clipId: string }) {
  const shadowId = `paperclip-front-shadow-${clipId}`;
  const metalId = `paperclip-metal-${clipId}`;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 80"
      /*
        Rim is y=22 → 27.5% of the viewBox. Lift to that rim, then tilt around
        the rim itself so the clamp stays planted on the panel edge while the
        body leans a little.
      */
      className="pointer-events-none absolute left-1 top-0 z-40 h-14 w-7 md:left-1.5 md:h-16 md:w-8"
      style={{ transform: 'translateY(-27.5%) rotate(14deg)', transformOrigin: '50% 27.5%' }}
      fill="none"
      overflow="visible"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <filter
          id={shadowId}
          x="-50%"
          y="-40%"
          width="200%"
          height="180%"
          colorInterpolationFilters="sRGB"
        >
          <feDropShadow dx="0.35" dy="0.9" stdDeviation="0.65" floodColor="rgba(0,0,0,0.34)" />
        </filter>
        {/* Cool steel grey — bright white reads as a UI icon on the tinted panels. */}
        <linearGradient id={metalId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c4c8ce" />
          <stop offset="42%" stopColor="#8e949c" />
          <stop offset="100%" stopColor="#6b717a" />
        </linearGradient>
      </defs>

      {/*
        Rim is y=22. Outer loop stays continuous across the rim (no floating gap).
        Only the short inner tip is cut at the rim — that wire continues behind
        the panel and is omitted below.
      */}
      {/* Outer loop: one continuous stroke — crosses the rim with no break. */}
      <g filter={`url(#${shadowId})`} stroke={`url(#${metalId})`} strokeWidth="2.7">
        <path d="M10 13.5 C10 4.8 30 4.8 30 13.5 V57 C30 69.5 10 69.5 10 57 V13.5" />
      </g>
      <g stroke="#e5e7eb" strokeWidth="0.9" opacity="0.68">
        <path d="M10.9 14 C11.2 6.2 28.8 6.2 29.1 14 V56.2 C28.8 67.6 11.2 67.6 10.9 56.2 V14" />
      </g>

      {/* Inner tip stops on the rim; its continuation stays behind the panel. */}
      <g stroke={`url(#${metalId})`} strokeWidth="2.7">
        <path d="M15 22 V16 C15 10.1 25 10.1 25 16 V22" />
      </g>
      <g stroke="#e5e7eb" strokeWidth="0.9" opacity="0.7">
        <path d="M15.85 21.4 V16.3 C16 11.2 24 11.2 24.15 16.3 V21.4" />
      </g>
    </svg>
  );
}

/**
 * Hit target for the dog-ear. Open state sits on the top-left notch; folded
 * state moves to the residual sheet's top-right (the back-face unfold mark).
 */
function DogEarHit({
  folded,
  onToggle,
  mode = 'fold',
}: {
  folded: boolean;
  onToggle: () => void;
  /** Desktop half-fold vs mobile full-card flip. */
  mode?: 'fold' | 'flip';
}) {
  const openLabel = mode === 'flip' ? '翻转名片' : '对折名片';
  const closedLabel = mode === 'flip' ? '翻回正面' : '展开名片';

  return (
    <button
      type="button"
      aria-expanded={!folded}
      aria-controls="profile-card-panel"
      aria-label={folded ? closedLabel : openLabel}
      onClick={onToggle}
      className={`absolute top-0 z-50 cursor-pointer border-0 bg-transparent p-0 ${
        folded ? 'right-0 left-auto' : 'left-0'
      }`}
      style={{
        width: 'var(--cut-size)',
        height: 'var(--cut-size)',
      }}
    />
  );
}

type DogEarCorner = 'top-left' | 'top-right';

/** Unfold-ear peel duration; keep in sync with `.profile-card-dog-ear-*` CSS. */
const DOG_EAR_MS = 520;
/** Card flip duration; keep in sync with `.profile-card-fold` transform. */
const FOLD_MS = 820;
/** Leaf fade after unfold lands; keep in sync with `.profile-card-fold` opacity. */
const LEAF_FADE_MS = 160;
/** Dwell on the folded ear before the load-time unfold demo. */
const INTRO_HOLD_MS = 720;

/**
 * Small folded tip. Size is CSS-driven (0 → --cut-size) from the corner so the
 * crease marches diagonally as the square grows. Top-left uses `--left-ear-open`;
 * top-right uses `--ear-open`.
 */
function DogEarMark({
  corner,
  className = '',
  tipColor = '#fff',
}: {
  corner: DogEarCorner;
  className?: string;
  /** Match the sheet this tip sits on (white front / grain back). */
  tipColor?: string;
}) {
  const isTopLeft = corner === 'top-left';

  return (
    <>
      <span
        aria-hidden="true"
        className={`profile-card-dog-ear-tip pointer-events-none absolute top-0 z-40 ${
          isTopLeft
            ? 'profile-card-dog-ear-tip--top-left left-0'
            : 'profile-card-dog-ear-tip--top-right right-0'
        } ${className}`}
        style={{
          // Tip that remains on the sheet (not the cutout that reveals below).
          clipPath: isTopLeft
            ? 'polygon(100% 0, 100% 100%, 0 100%)'
            : 'polygon(0 0, 100% 100%, 0 100%)',
          background: tipColor,
        }}
      />
      <svg
        className={`profile-card-dog-ear-crease pointer-events-none absolute top-0 z-40 text-zinc-300 ${
          isTopLeft
            ? 'profile-card-dog-ear-crease--top-left left-0'
            : 'profile-card-dog-ear-crease--top-right right-0'
        }`}
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <path
          className="profile-card-crease-dash"
          d={isTopLeft ? 'M0 100 L100 0 L100 100 Z' : 'M0 0 L100 100 L0 100 Z'}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeDasharray="6 4"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </>
  );
}

/** Concise bio — single source for desktop + mobile blocks. */
function ProfileBio({
  layout,
}: {
  layout: Pick<ProfileLayoutKnobs, 'listGap' | 'listItemGap' | 'listIndent'>;
}) {
  return (
    <>
      <p>我是马鹿🫎，会在这里记录我的思考。</p>
      <ul
        className="list-disc [&>li+li]:mt-(--list-item-gap)"
        style={
          {
            marginTop: `${layout.listGap}rem`,
            paddingLeft: `${layout.listIndent}rem`,
            '--list-item-gap': `${layout.listItemGap}rem`,
          } as CSSProperties
        }
      >
        <li>产品工程：全栈开发+UI/UX</li>
        <li>Agent开发：Harness & Service</li>
        <li>AI ops：AI流程提效+运维部署</li>
        <li>爱好&创作：ACGN、产品、设计</li>
      </ul>
    </>
  );
}

/** GitHub + email rows. */
function ProfileLinks({ layout }: { layout: Pick<ProfileLayoutKnobs, 'linksGap' | 'linksFontSize'> }) {
  return (
    <div className="flex flex-col items-start" style={{ gap: `${layout.linksGap}rem` }}>
        <a
          href="https://github.com/bakkaC"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-mono"
          style={{ fontSize: `${layout.linksFontSize}px` }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
          </svg>
          https://github.com/bakkaC
        </a>
        <div
          className="inline-flex items-center gap-1 font-mono tracking-wider"
          style={{ fontSize: `${layout.linksFontSize}px` }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256" aria-hidden="true"><path d="M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48ZM203.43,64,128,133.15,52.57,64ZM216,192H40V74.19l82.59,75.71a8,8,0,0,0,10.82,0L216,74.19V192Z"></path></svg>
          althorchxr@gmail.com
        </div>
    </div>
  );
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Quiet WIP stamp for card backs — leaves room for future back-face content. */
function ProfileCardBackWipMark({ className = '' }: { className?: string }) {
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 top-[72%] flex justify-center px-6 md:inset-0 md:top-auto md:h-full md:items-center ${className}`}
    >
      <span
        className="inline-flex items-center border border-dashed border-zinc-500/80 px-4 py-2 text-base font-medium text-black md:text-lg"
        style={{
          fontFamily:
            '"Songti SC", "Songti TC", "Noto Serif SC", "Source Han Serif SC", SimSun, serif',
        }}
      >
        WIP · 开发中
      </span>
    </div>
  );
}

export function ProfileCard({
  baseUrl,
  accordionLatest,
  onFoldChange,
  variant = 'live',
  activeIndex: activeIndexProp,
  onActiveIndexChange,
}: ProfileCardProps) {
  const isBackdrop = variant === 'backdrop';
  const [folded, setFolded] = useState(false);
  /*
    After the 3D leaf lands, raise the residual sheet and peel the top-right
    unfold ear open. Peek stays correct without punching a hole through
    preserve-3d (which would composite to the page paper and kill the peel).
  */
  const [foldSettled, setFoldSettled] = useState(false);
  /** Top-right unfold ear (after the card lands folded). */
  const [earOpen, setEarOpen] = useState(false);
  /** Top-left open-state ear (mirrored grow; open while the card is expanded). */
  const [leftEarOpen, setLeftEarOpen] = useState(true);
  /*
    While the reverse flip runs, keep the live sheet clipped to the right half
    so the full card does not flash underneath the swinging leaf.
  */
  const [holdRightHalf, setHoldRightHalf] = useState(false);
  /** Hide until we know whether to mount folded for the intro (avoids a flash). */
  const [stageReady, setStageReady] = useState(false);
  /** Load-time unfold demo is driving the ear / fold — ignore user toggles. */
  const [introPlaying, setIntroPlaying] = useState(false);
  /** Snap into folded pose without playing the fold transition. */
  const [foldInstant, setFoldInstant] = useState(false);
  /*
    FallingText stays mounted through the fold flip and only unmounts once the
    card has landed folded — avoids a pop-out the moment the user clicks fold.
  */
  const [fallingActive, setFallingActive] = useState(false);
  const earTimerRef = useRef<number | null>(null);
  const introTimerRef = useRef<number | null>(null);
  const beginUnfoldRef = useRef<() => void>(() => {});
  /** Unscaled card root; wrapper height is offsetHeight × cardScale. */
  const scaleRef = useRef<HTMLDivElement>(null);
  const [scaleLayoutHeight, setScaleLayoutHeight] = useState<number>();
  const [cardScale, setCardScale] = useState(PROFILE_CARD_SCALE_MOBILE);
  /** `md+` keeps the underlay stack + half-fold; below that is upright full-card flip. */
  const [isMdUp, setIsMdUp] = useState(false);
  const [isLgUp, setIsLgUp] = useState(false);
  const [activeIndexState, setActiveIndexState] = useState(2);
  const activeIndex = activeIndexProp ?? activeIndexState;
  const setActiveIndex = (index: number) => {
    onActiveIndexChange?.(index);
    if (activeIndexProp === undefined) setActiveIndexState(index);
  };
  const layoutForViewport: ProfileLayoutKnobs = isLgUp
    ? PROFILE_LAYOUT_LG
    : isMdUp
      ? PROFILE_LAYOUT_MD
      : PROFILE_LAYOUT_MOBILE;
  const frameBreakpoint: ProfileFrameBreakpoint = isLgUp ? 'lg' : isMdUp ? 'md' : 'mobile';
  const illustrationBreakpoint: ProfileIllustrationBreakpoint = frameBreakpoint;
  const [illustrationKnobs, setIllustrationKnobs] = useState<ProfileIllustrationKnobsByBreakpoint>(
    () => structuredClone(PROFILE_ILLUSTRATION_DEFAULTS),
  );
  const illustrationOffsetXRem = illustrationKnobs[illustrationBreakpoint].offsetXRem;
  const titleZhKnobs = ACCORDION_TITLE_ZH[frameBreakpoint];
  const frameKnobs = PROFILE_FRAME_KNOBS[frameBreakpoint];
  const frameBaseRem = PROFILE_FRAME_BASE_HEIGHT[frameBreakpoint];
  const cardHeightRem = Math.max(4, frameBaseRem + frameKnobs.heightOffset);
  const accordionHeightRem = Math.max(4, frameBaseRem + frameKnobs.accordionHeight);
  const accordionActiveWidthRem = Math.max(2, frameKnobs.activeWidth);
  const accordionCollapsedWidthRem = Math.max(1, frameKnobs.collapsedWidth);
  /* Mobile/md keep the original 1.5rem insets; only LG uses the settled knobs. */
  const cornerInset = isLgUp ? PROFILE_CORNER_LG : PROFILE_CORNER_DEFAULTS;
  /*
    Three fixed tones aligned with the accordion: Thoughts=yellow, Notes=blue,
    Posts=red. Mobile shortens multi-word labels so they stay one token on the
    narrow floor.
  */
  const fallingLabels = [
    ...(isMdUp
      ? [
          { text: 'UI/UX', tone: 'yellow' as const },
          { text: 'Motion', tone: 'yellow' as const },
          { text: 'Graphic Designer', tone: 'yellow' as const },
          { text: 'AI Agent', tone: 'blue' as const },
          { text: 'Fullstack Dev', tone: 'blue' as const },
          { text: 'Product Engineer', tone: 'blue' as const },
        ]
      : [
          { text: 'UI/UX', tone: 'yellow' as const },
          { text: 'Motion', tone: 'yellow' as const },
          { text: 'Graphic', tone: 'yellow' as const },
          { text: 'AI Agent', tone: 'blue' as const },
          { text: 'Fullstack', tone: 'blue' as const },
          { text: 'Product', tone: 'blue' as const },
        ]),
    { text: 'Anime', tone: 'red' as const },
    { text: 'GalGame', tone: 'red' as const },
    { text: 'Manga', tone: 'red' as const },
    { text: 'Ranobe', tone: 'red' as const },
    { text: 'Movie', tone: 'red' as const },
  ];
  const now = new Date();
  const dateParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    weekday: 'short',
  }).formatToParts(now);
  const getDatePart = (type: Intl.DateTimeFormatPartTypes) =>
    dateParts.find((part) => part.type === type)?.value ?? '';
  const monthLabel = getDatePart('month');
  const dayLabel = getDatePart('day');
  const yearLabel = getDatePart('year');
  const weekdayLabel = getDatePart('weekday');

  const accordionItems = [
    {
      id: 1,
      title: 'Notes',
      titleZh: '笔记',
      captions: ['Tech Notes', 'Learning Record'],
      captionArt: `${baseUrl}vectors/home-notes-label.svg`,
      topicArt: `${baseUrl}vectors/home-notes-topic.svg`,
      bgClass: 'bg-blue-500/80',
      /** Hue and chroma of `blue-500`. */
      tint: { hue: '259.8', chroma: '0.188' },
      art: `${baseUrl}vectors/notes-cover.svg`,
      link: withBase(baseUrl, '/notes'),
      latest: accordionLatest.notes,
    },
    {
      id: 2,
      title: 'Thoughts',
      titleZh: '思考',
      captions: ['Musings', 'Domain Articales'],
      captionArt: `${baseUrl}vectors/home-thoughts-label.svg`,
      topicArt: `${baseUrl}vectors/home-thoughts-topic.svg`,
      bgClass: 'bg-yellow-400/80',
      /** Hue and chroma of `yellow-400`. */
      tint: { hue: '91.9', chroma: '0.173', lightness: ACCENT_TINT_LIGHTNESS_YELLOW },
      art: `${baseUrl}vectors/london-new-york-flight.svg`,
      link: withBase(baseUrl, '/thoughts'),
      latest: accordionLatest.thoughts,
    },
    {
      id: 3,
      title: 'Posts',
      titleZh: '杂记',
      captions: ['life Memos', 'Immsaneous Diaries'],
      captionArt: `${baseUrl}vectors/home-posts-label.svg`,
      topicArt: `${baseUrl}vectors/home-posts-topic.svg`,
      bgClass: 'bg-red-500/80',
      /** Hue and chroma of `red-500`. */
      tint: { hue: '25.3', chroma: '0.208' },
      art: `${baseUrl}vectors/brockmann.svg`,
      link: withBase(baseUrl, '/posts'),
      latest: accordionLatest.posts,
    },
  ];

  const activeTint = accordionItems[activeIndex].tint;
  const activeExcerpt = accordionItems[activeIndex].latest?.excerpt?.trim() ?? '';

  const clearEarTimer = () => {
    if (earTimerRef.current != null) {
      window.clearTimeout(earTimerRef.current);
      earTimerRef.current = null;
    }
  };

  const clearIntroTimer = () => {
    if (introTimerRef.current != null) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
  };

  useEffect(
    () => () => {
      clearEarTimer();
      clearIntroTimer();
    },
    [],
  );

  useEffect(() => {
    if (isBackdrop || !import.meta.env.DEV) return;
    setIllustrationKnobs(loadProfileIllustrationKnobs());
  }, [isBackdrop]);

  useEffect(() => {
    onFoldChange?.(folded);
  }, [folded, onFoldChange]);

  useEffect(() => {
    if (isBackdrop) {
      // Backdrop always paints the desktop open sheet; bloom CSS owns scale.
      setIsMdUp(true);
      setIsLgUp(true);
      setCardScale(1);
      setStageReady(true);
      return;
    }
    const media = window.matchMedia(PROFILE_CARD_SCALE_MQ);
    const lgMedia = window.matchMedia(PROFILE_CARD_LG_MQ);
    const sync = () => {
      setIsMdUp(media.matches);
      setIsLgUp(lgMedia.matches);
      setCardScale(media.matches ? PROFILE_CARD_SCALE_DESKTOP : PROFILE_CARD_SCALE_MOBILE);
    };
    sync();
    media.addEventListener('change', sync);
    lgMedia.addEventListener('change', sync);
    return () => {
      media.removeEventListener('change', sync);
      lgMedia.removeEventListener('change', sync);
    };
  }, [isBackdrop]);

  /*
    `transform: scale` does not shrink layout box. Measure the unscaled card and
    pin the outer wrapper to scaled height so the latest-posts block sits snug.
  */
  useLayoutEffect(() => {
    const node = scaleRef.current;
    if (!node || !stageReady) return;

    const sync = () => {
      setScaleLayoutHeight(node.offsetHeight * cardScale);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => observer.disconnect();
  }, [stageReady, folded, foldSettled, holdRightHalf, leftEarOpen, earOpen, cardScale, isMdUp, isLgUp]);

  useEffect(() => {
    // Mobile: keep foldSettled in lockstep; ear peels after the flip lands
    // (handleFoldTransitionEnd + fallback timer below).
    if (!isMdUp) {
      setFoldSettled(folded);
      if (!folded) {
        setEarOpen(false);
        return;
      }
      setLeftEarOpen(false);
      if (introPlaying) return;
      if (prefersReducedMotion()) {
        setEarOpen(true);
        return;
      }
      const timer = window.setTimeout(() => setEarOpen(true), FOLD_MS + 40);
      return () => window.clearTimeout(timer);
    }
    if (!folded) {
      setFoldSettled(false);
      setEarOpen(false);
      return;
    }
    setLeftEarOpen(false);
    // Intro owns settle / ear timing after the instant folded snap.
    if (introPlaying) return;
    // Reduced-motion skips the transform transition, so settle immediately.
    if (prefersReducedMotion()) {
      setFoldSettled(true);
      return;
    }
    // Fallback if transitionend is missed (tab backgrounded, etc.).
    const timer = window.setTimeout(() => setFoldSettled(true), 900);
    return () => window.clearTimeout(timer);
  }, [folded, introPlaying, isMdUp]);

  useEffect(() => {
    if (!isMdUp) return;
    if (!foldSettled) {
      setEarOpen(false);
      return;
    }
    // Intro grows the right ear on its own schedule.
    if (introPlaying) return;
    if (prefersReducedMotion()) {
      setEarOpen(true);
      return;
    }
    // Next frame so the closed-ear clip-path paints before we open it.
    const id = window.requestAnimationFrame(() => setEarOpen(true));
    return () => window.cancelAnimationFrame(id);
  }, [foldSettled, introPlaying, isMdUp]);

  // Start FallingText only once the sheet is fully open after intro/unfold.
  useEffect(() => {
    if (!stageReady || introPlaying) return;
    if (!isMdUp) {
      if (!folded) setFallingActive(true);
      return;
    }
    if (!folded && !holdRightHalf && leftEarOpen) {
      setFallingActive(true);
    }
  }, [stageReady, introPlaying, folded, holdRightHalf, leftEarOpen, isMdUp]);

  // Keep it through the fold flip; drop only after the card has landed folded.
  useEffect(() => {
    if (foldSettled) setFallingActive(false);
  }, [foldSettled]);

  const finishUnfoldReveal = () => {
    // Reveal the full sheet under the still-opaque landed leaf, then open the
    // left ear after the leaf has faded — avoids a pop flash on the left half.
    setHoldRightHalf(false);
    clearEarTimer();
    if (prefersReducedMotion()) {
      setLeftEarOpen(true);
      return;
    }
    earTimerRef.current = window.setTimeout(() => setLeftEarOpen(true), LEAF_FADE_MS);
  };

  const beginUnfold = () => {
    if (!isMdUp) {
      setFolded(false);
      return;
    }
    setHoldRightHalf(true);
    setFoldSettled(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFolded(false));
    });
    // Fallback if transitionend is missed (transitionend also calls this).
    clearEarTimer();
    if (prefersReducedMotion()) {
      finishUnfoldReveal();
      return;
    }
    earTimerRef.current = window.setTimeout(finishUnfoldReveal, FOLD_MS);
  };
  beginUnfoldRef.current = beginUnfold;

  const beginFold = () => {
    setFolded(true);
  };

  const toggleFold = () => {
    if (introPlaying) return;
    clearEarTimer();
    if (!isMdUp) {
      if (folded) {
        // Close the back-face ear first, then flip to the front.
        if (earOpen && !prefersReducedMotion()) {
          setEarOpen(false);
          earTimerRef.current = window.setTimeout(beginUnfold, DOG_EAR_MS);
          return;
        }
        beginUnfold();
        return;
      }
      setLeftEarOpen(false);
      beginFold();
      return;
    }
    if (folded) {
      // Close the top-right ear first, then reverse the card flip.
      if (earOpen && !prefersReducedMotion()) {
        setEarOpen(false);
        earTimerRef.current = window.setTimeout(beginUnfold, DOG_EAR_MS);
        return;
      }
      beginUnfold();
      return;
    }
    // Close the top-left ear first, then start the card flip.
    if (leftEarOpen && !prefersReducedMotion()) {
      setLeftEarOpen(false);
      earTimerRef.current = window.setTimeout(beginFold, DOG_EAR_MS);
      return;
    }
    beginFold();
  };

  /*
    Boot sequence (under the loader veil, then after it lifts):
    1. Arm in useLayoutEffect — snap folded pose + clear `invisible` before
       the browser paints the hydrated frame (SSR starts invisible so the open
       pose cannot flash; without layout-phase arming the veil can lift onto a
       blank page).
    2. Play — once `bakkac:boot-ready` fires, run the unfold demo.
  */
  useLayoutEffect(() => {
    if (isBackdrop) return;

    const md = window.matchMedia(PROFILE_CARD_SCALE_MQ).matches;
    const lg = window.matchMedia(PROFILE_CARD_LG_MQ).matches;
    setIsMdUp(md);
    // Boot arm must sync lg too — otherwise the first hydrated frame uses
    // mobile/md layout knobs until the matchMedia effect catches up.
    setIsLgUp(lg);
    setCardScale(md ? PROFILE_CARD_SCALE_DESKTOP : PROFILE_CARD_SCALE_MOBILE);

    if (prefersReducedMotion()) {
      setLeftEarOpen(true);
      setStageReady(true);
      signalStageArmed();
      return;
    }

    setFoldInstant(true);
    setLeftEarOpen(false);
    setFolded(true);
    setIntroPlaying(true);
    setEarOpen(true);
    setFoldSettled(true);
    setStageReady(true);
  }, [isBackdrop]);

  useEffect(() => {
    if (isBackdrop || prefersReducedMotion()) return;

    let cancelled = false;
    const md = window.matchMedia(PROFILE_CARD_SCALE_MQ).matches;

    const armFrame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (cancelled) return;
        signalStageArmed();

        void waitForBootReady().then(() => {
          if (cancelled) return;
          setFoldInstant(false);
          introTimerRef.current = window.setTimeout(() => {
            setEarOpen(false);
            introTimerRef.current = window.setTimeout(() => {
              beginUnfoldRef.current();
              introTimerRef.current = window.setTimeout(
                () => {
                  setIntroPlaying(false);
                },
                md ? FOLD_MS + LEAF_FADE_MS + 40 : FOLD_MS + 40,
              );
            }, DOG_EAR_MS);
          }, INTRO_HOLD_MS);
        });
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(armFrame);
      clearIntroTimer();
    };
  }, []);

  const handleFoldTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.propertyName !== 'transform') return;
    if (event.target !== event.currentTarget) return;
    if (!isMdUp) {
      if (folded) {
        // Peel the back-face ear after the flip lands.
        requestAnimationFrame(() => setEarOpen(true));
        return;
      }
      setLeftEarOpen(true);
      return;
    }
    if (folded) {
      setFoldSettled(true);
      return;
    }
    clearEarTimer();
    finishUnfoldReveal();
  };

  const renderCardInterior = (opts: {
    motion: boolean;
    clipPrefix: string;
    showIllustration?: boolean;
    /** Drop bio / links / wordmark — used by the ambient bloom clone. */
    hideCopy?: boolean;
  }) => (
    <>
          <DogEarMark corner="top-left" />
          {/*
            Poster type (desktop): stays mounted through fold/ear so it rides
            with the sheet instead of blinking with leftEarOpen. Vertical
            writing mode, not rotate(), so the glyphs stay in the sheet plane
            and don't shimmer while the leaf turns.
          */}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 z-0 hidden overflow-visible md:block"
            style={{
              width: 'min(70%, 28rem)',
              color: accentTypeTint(activeTint),
            }}
            aria-hidden="true"
          >
            <span
              className="absolute top-[-0.85em] left-[-0.5em] font-sans text-[clamp(4.5rem,14vw,9rem)] font-black uppercase leading-none tracking-tighter"
              style={{
                /* Nudge ~1 glyph up so the lead letter bleeds past the top edge.
                   left -0.5em keeps the ink on the same edge the old rotate() used. */
                writingMode: 'vertical-lr',
                textOrientation: 'sideways',
                whiteSpace: 'nowrap',
              }}
            >
              {`blog${accordionItems[activeIndex].title}`}
            </span>
            <span
              className="absolute top-26 left-[4.75rem] inline-flex items-center gap-1.5 antialiased lg:top-34 lg:left-[5.5rem]"
              style={{
                /* Same top as `.profile-card-copy` so it lines up with the bio. */
                writingMode: 'vertical-lr',
                textOrientation: 'sideways',
                whiteSpace: 'nowrap',
              }}
            >
              <span
                className="inline-flex items-center px-1 py-px font-sans text-[9px] font-extrabold leading-none tracking-wide text-white lg:text-[10px]"
                style={{ backgroundColor: accentTypeTint(activeTint) }}
              >
                {`#${String(accordionItems[activeIndex].id).padStart(2, '0')}`}
              </span>
              <span className="font-sans text-[11px] font-extrabold uppercase leading-none tracking-wide lg:text-xs">
                {accordionItems[activeIndex].title}
              </span>
            </span>
          </div>
          {/* Wordmark rides with the sheet so it folds away instead of lingering on the page. */}
          {/*
            Wordmark + bio/links: on md/lg the copy's left edge is the avatar
            circle's left tangent (`bioLeft`), not the SVG box.
          */}
          {opts.hideCopy ? null : (
            <PostMark
              baseUrl={baseUrl}
              layout={layoutForViewport}
              className="pointer-events-none absolute z-20 text-slate-900"
              style={{
                left: `${layoutForViewport.markLeft}rem`,
                top: `${layoutForViewport.markTop}rem`,
                width: `${layoutForViewport.markWidth}rem`,
              }}
            />
          )}
          {/*
            Desktop only: absolute copy aligned with 「博客」. Mobile keeps the
            original in-flow block beside the date label (see below).
          */}
          {opts.hideCopy ? null : (
            <div
              className="profile-card-copy absolute z-10 hidden flex-col items-start text-black md:flex"
              style={{
                ...(isMdUp
                  ? {
                      left: `${layoutForViewport.bioLeft}rem`,
                      top: `${layoutForViewport.bioTop}rem`,
                      width: `${layoutForViewport.bioWidth}rem`,
                    }
                  : undefined),
              }}
            >
              <div
                style={{
                  marginBottom: `${layoutForViewport.blockGap}rem`,
                  maxWidth: `${layoutForViewport.bioMaxWidth}rem`,
                  fontSize: `${layoutForViewport.bioFontSize}rem`,
                  lineHeight: `${layoutForViewport.bioLineHeight}rem`,
                }}
              >
                <ProfileBio layout={layoutForViewport} />
              </div>
              <ProfileLinks layout={layoutForViewport} />
            </div>
          )}
      <span
        className="pointer-events-none absolute z-30 hidden h-6 w-6 border-r-2 border-t-2 border-slate-900 max-md:block lg:block"
        style={{
          right: `${cornerInset.topRightRight}rem`,
          top: `${cornerInset.topRightTop}rem`,
        }}
      />
      {/* Bottom-left bracket is desktop-only — mobile never carried this mark. */}
      <span
        className="pointer-events-none absolute z-30 hidden h-6 w-6 border-l-2 border-b-2 border-slate-900 lg:block"
        style={{
          left: `${cornerInset.bottomLeftLeft}rem`,
          bottom: `${cornerInset.bottomLeftBottom}rem`,
        }}
      />
      {/* Bottom-right: 「博客」in the original seal frame (no trailing period). */}
      <img
        src={`${baseUrl}vectors/blog-wordmark.svg`}
        alt=""
        aria-hidden="true"
        draggable={false}
        width={37}
        height={19}
        className="pointer-events-none absolute right-5 bottom-4.5 z-30 h-5 w-auto select-none md:right-3 md:bottom-1.5 md:h-4.5 lg:right-6 lg:bottom-3 lg:h-6"
      />
      <div className="relative z-0 top-28 w-full md:top-32 md:max-w-xs text-black md:shrink-0">
        {/* Mobile original: in-flow bio above the date label. Hidden from md up. */}
        {opts.hideCopy ? null : (
          <div
            className="relative z-10 flex flex-col items-start md:hidden"
            style={{
              marginTop: `${layoutForViewport.bioTop}rem`,
              marginBottom: `${layoutForViewport.bioBottom}rem`,
            }}
          >
            <div
              className="text-slate-800"
              style={{
                marginBottom: `${layoutForViewport.blockGap}rem`,
                maxWidth: `${layoutForViewport.bioMaxWidth}rem`,
                fontSize: `${layoutForViewport.bioFontSize}rem`,
                lineHeight: `${layoutForViewport.bioLineHeight}rem`,
              }}
            >
              <ProfileBio layout={layoutForViewport} />
            </div>
            <ProfileLinks layout={layoutForViewport} />
          </div>
        )}
        <div className="absolute z-0 inline-flex -translate-y-full items-center gap-1 pb-2 tracking-wider font-mono text-[10px]">
          {opts.showIllustration !== false ? (
            <ProfileIllustration
              baseUrl={baseUrl}
              className="pointer-events-none absolute z-0 aspect-316/211 h-auto w-36 md:w-[clamp(10rem,18vw,15rem)]"
              style={{
                transform: `translateX(${illustrationOffsetXRem}rem) translateY(0.5rem)`,
              }}
            />
          ) : null}
        </div>
        <GrayStripColumn
          excerpt={activeExcerpt}
          activeKey={activeIndex}
          monthLabel={monthLabel}
          dayLabel={dayLabel}
          yearLabel={yearLabel}
          weekdayLabel={weekdayLabel}
          badgeFill={accentTint(activeTint)}
          showExcerpt={isLgUp}
        />
      </div>

      {opts.motion && fallingActive ? (
        /*
          Armed after unfold; stays mounted for the whole fold flip and only
          clears once foldSettled — so clicking fold does not pop the words away.
        */
        <div
          /*
            Physics floor sits on the zinc wash. LG left/right tuned to the
            visible gray band (not the 200vw wash overflow).
          */
          className="pointer-events-none absolute bottom-72 -left-4 -right-4 z-20 h-56 md:bottom-4 md:left-16 md:right-2 md:h-48 lg:bottom-10 lg:left-24 lg:right-2 lg:h-56"
          aria-hidden="true"
        >
          <Suspense fallback={null}>
            <FallingText
              words={fallingLabels}
              highlightClass="highlighted"
              trigger="auto"
              gravity={0.56}
              chaosFactor={isLgUp ? 1.75 : 1.5}
              fontSize="clamp(0.62rem,1.55vw,1.2rem)"
              mouseConstraintStiffness={0.9}
              interactive={false}
            />
          </Suspense>
        </div>
      ) : null}

      {/* Mobile: pull past the card's own padding so the panels meet the corner marks. Width must grow with the negative margins, or `w-full` just shifts the box left. */}
      {/*
        `overflow-x-auto` forces the cross-axis to clip too, so paperclip tops
        would be shaved off. Reserve enough room for the tilted clip + shadow,
        then cancel it with a matching negative margin so parent height is unchanged.
      */}
      <div
        className={`relative z-10 -mx-6 -mb-6 -mt-8 flex w-[calc(100%+3rem)] items-center justify-center gap-3 overflow-x-auto pt-8 md:mx-0 md:ml-auto md:mb-0 md:-mt-9 md:w-auto md:flex-1 md:items-start md:min-w-0 md:justify-end md:gap-4 md:overflow-visible md:pt-9 ${
          isMdUp ? '' : 'min-h-70'
        }`}
        style={
          isMdUp
            ? {
                height: `${cardHeightRem}rem`,
                minHeight: `${cardHeightRem}rem`,
                transform:
                  frameKnobs.accordionX || frameKnobs.accordionY
                    ? `translate(${frameKnobs.accordionX}rem, ${frameKnobs.accordionY}rem)`
                    : undefined,
              }
            : undefined
        }
      >
        {accordionItems.map((item, index) => (
          <div
            key={item.id}
            className={`relative cursor-pointer overflow-visible rounded-none bg-transparent transition-[width] duration-700 ease-in-out md:backdrop-blur-md md:backdrop-saturate-150 ${
              isMdUp ? '' : 'h-70'
            } ${
              index === activeIndex ? 'w-[16rem] md:w-88' : 'w-12 md:w-16'
            }`}
            style={
              isMdUp
                ? {
                    height: `${accordionHeightRem}rem`,
                    ...(isLgUp
                      ? {
                          width: `${
                            index === activeIndex
                              ? accordionActiveWidthRem
                              : accordionCollapsedWidthRem
                          }rem`,
                        }
                      : {}),
                  }
                : undefined
            }
            /*
              Hover-expand is desktop-only. Touch browsers fire a synthetic
              `mouseenter` before `click`, which would mark the panel active and
              make the same tap navigate instead of expand-first.
            */
            onMouseEnter={isMdUp ? () => setActiveIndex(index) : undefined}
            onClick={() => {
              if (index === activeIndex) {
                window.location.href = item.link;
              } else {
                setActiveIndex(index);
              }
            }}
          >
            {/* Clip washes and art to the panel; the paperclip stays outside so its top loop can clear the rim. */}
            <div className="absolute inset-0 overflow-hidden">
              <div className={`absolute inset-0 z-0 ${item.bgClass}`} />
              <div
                className="pointer-events-none absolute inset-0 z-[1] bg-cover opacity-50 invert"
                style={{ backgroundImage: `url(${BRUSH_WASH_URL})` }}
              />
              <div className="pointer-events-none absolute inset-0 z-10 bg-black/10" />
              {/* `max-h-full` keeps the square art letterboxed inside the shorter mobile panel instead of being clipped. */}
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex aspect-square w-full items-center justify-center transition-opacity duration-700 ease-in-out ${
                  index === activeIndex ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <img
                  src={item.art}
                  alt=""
                  className="h-full w-full object-contain"
                  {...(!isBackdrop && index === activeIndex
                    ? { 'data-boot-critical': '' }
                    : {})}
                />
                {/*
                  Match `text.svg`: script topic sits under the caption block
                  (`TECH NOTES` / `LEARNING RECORD`), not behind the bottom title.
                */}
                <div className="pointer-events-none absolute left-[27%] top-[11.5%] z-30 w-[65%]">
                  <img
                    src={item.topicArt}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -z-10 max-w-none select-none"
                    style={{
                      left: '-6%',
                      top: '-30%',
                      width: '150%',
                      height: '200%',
                      opacity: 1,
                    }}
                    {...(!isBackdrop && index === activeIndex
                      ? { 'data-boot-critical': '' }
                      : {})}
                  />
                  <img
                    src={item.captionArt}
                    alt={item.captions.join(', ')}
                    className="relative z-10 block h-auto w-full"
                    {...(!isBackdrop && index === activeIndex
                      ? { 'data-boot-critical': '' }
                      : {})}
                  />
                </div>
                {/*
                  Vertical Chinese label in the L-arrow stem — per-breakpoint
                  (`ACCORDION_TITLE_ZH`).
                */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute z-30 select-none font-medium leading-none tracking-[0.22em] text-slate-900"
                  style={{
                    writingMode: 'vertical-rl',
                    fontFamily:
                      '"Songti SC", "STSong", "Noto Serif CJK SC", "SimSun", serif',
                    left: `${titleZhKnobs.leftPct}%`,
                    top: `${titleZhKnobs.topPct}%`,
                    fontSize: `${titleZhKnobs.fontSizeRem}rem`,
                  }}
                >
                  {`「${item.titleZh}」`}
                </span>
              </div>
              {/*
                Mobile keeps only the # mark — the LATEST teaser needs the wider
                open panel and reads as clutter under ~768px. When a latest
                entry exists, hide this # from `md` up so the teaser owns it.
              */}
              <span
                className={`pointer-events-none absolute left-[74%] top-[76%] z-30 whitespace-nowrap font-sans text-[10px] text-white transition-opacity duration-700 ease-in-out md:text-xs ${
                  item.latest ? 'md:hidden' : ''
                } ${index === activeIndex ? 'opacity-100' : 'opacity-0'}`}
              >
                #{String(item.id).padStart(2, '0')}
              </span>
              {item.latest ? (
                <a
                  href={item.latest.href}
                  onClick={(event) => event.stopPropagation()}
                  aria-label={`最新：${item.latest.title}`}
                  className={`absolute inset-x-[8%] top-[72%] z-30 hidden overflow-hidden text-left text-white transition-opacity duration-300 ease-in-out md:block ${
                    /*
                      Full panel inset so the divider runs edge-to-edge. Nowrap +
                      truncate keep collapse from reflowing while the panel clips.
                    */
                    index === activeIndex
                      ? 'md:pointer-events-auto md:opacity-100'
                      : 'md:pointer-events-none md:opacity-0'
                  }`}
                >
                  <span className="flex w-full items-baseline justify-between gap-3 whitespace-nowrap border-b-2 border-dashed border-white/40 pb-1 text-white">
                    <span className="flex items-baseline gap-x-1 font-sans text-[9px] font-medium leading-none md:text-[10px]">
                      <span>LATEST</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.latest.dateLabel}</span>
                    </span>
                    <span className="shrink-0 font-sans text-[10px] leading-none md:text-xs">
                      #{String(item.id).padStart(2, '0')}
                    </span>
                  </span>
                  <span className="mt-2.5 flex min-w-0 items-center gap-2">
                    <span className="flex min-w-0 max-w-[58%] shrink items-center gap-1">
                      <span className="min-w-0 truncate text-[13px] font-semibold leading-none md:text-sm lg:text-[15px]">
                        {item.latest.title}
                      </span>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        fill="none"
                        className="size-3.5 shrink-0 text-white md:size-4"
                      >
                        <path
                          d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    {item.latest.tags.length > 0 ? (
                      <span className="min-w-0 flex-1 truncate text-right font-sans text-[9px] leading-none text-white md:text-[10px]">
                        {item.latest.tags.map((tag) => `#${tag}`).join(' · ')}
                      </span>
                    ) : null}
                  </span>
                </a>
              ) : null}
              {/*
                Collapsed-only script watermark: static upright-to-vertical pose,
                no rotate tween. Sized from panel height so expanding width does
                not enlarge it. Visible when collapsed, gone when expanded.
              */}
              <img
                src={item.topicArt}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute z-20 max-w-none select-none transition-opacity duration-700 ease-in-out"
                style={{
                  // Desktop: right-edge + origin-top keeps the pre-rotate pose.
                  // Mobile: center-rotate like the upright title, then 8px left
                  // so the topic script sits with the collapsed strip.
                  left: isMdUp ? '100%' : 'calc(50% - 8px)',
                  top: '50%',
                  height: '16%',
                  width: 'auto',
                  transform: isMdUp
                    ? 'translateX(-50%) rotate(90deg)'
                    : 'translate(-50%, -50%) rotate(90deg)',
                  transformOrigin: isMdUp ? 'center top' : 'center',
                  filter: 'brightness(0.8) saturate(1.15)',
                  opacity: index === activeIndex ? 0 : 1,
                }}
              />
              <div
                className={`absolute left-1/2 z-30 -translate-x-1/2 transition-all duration-300 ${
                  index === activeIndex ? 'bottom-[8%] rotate-0 md:bottom-6' : 'bottom-[21%] rotate-90 md:bottom-24'
                }`}
              >
                <span className="relative z-10 whitespace-nowrap font-sans text-2xl font-bold text-white md:text-3xl lg:text-4xl">
                  {item.title}
                </span>
              </div>
            </div>
            <AccordionPaperclip clipId={`${opts.clipPrefix}${item.id}`} />
          </div>
        ))}
      </div>
    </>
  );

  const tiltPad = isMdUp ? PROFILE_CARD_TILT_PAD_PX * cardScale : 0;
  const shellHeight =
    scaleLayoutHeight == null ? undefined : scaleLayoutHeight + tiltPad * 2;
  const cardTiltDeg = isMdUp ? PROFILE_CARD_TILT_DEG : 0;

  const renderFrontSheet = (opts: {
    motion: boolean;
    clipPrefix: string;
    showIllustration?: boolean;
    hideCopy?: boolean;
  }) => (
    <div className="profile-card-sheet relative flex w-full flex-col items-center gap-20 overflow-visible bg-white p-12 md:flex-row md:flex-nowrap md:items-center md:justify-between md:gap-8 md:p-8 lg:gap-12 lg:p-16">
      {renderCardInterior(opts)}
    </div>
  );

  if (isBackdrop) {
    return (
      <div
        className="profile-card-stage profile-card-stage--left-ear-open pointer-events-none w-full select-none"
        aria-hidden="true"
      >
        {renderFrontSheet({
          motion: false,
          clipPrefix: 'backdrop-',
          showIllustration: true,
          hideCopy: true,
        })}
      </div>
    );
  }

  return (
    /*
      Scale shell (identity for now). Outer height still tracks measured size
      (+ tilt pad on desktop) so following sections clear the stack.
    */
    <div
      className="relative w-full overflow-visible"
      style={{ height: shellHeight, paddingTop: tiltPad }}
    >
      <div
        ref={scaleRef}
        className={`relative w-full origin-top ${stageReady ? '' : 'invisible'}`}
        style={{
          transform: `scale(${cardScale})`,
          transformOrigin: 'top center',
        }}
      >
        <div className="relative w-full">
          {/*
            Desktop only: underlay −3° under the live +1° card. Mobile drops the
            under-sheet and stays upright — the grain/lineart move to the flip back.
          */}
          {isMdUp ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 overflow-visible"
              style={{
                transform: `rotate(${-PROFILE_UNDERLAY_TILT_DEG}deg)`,
                transformOrigin: 'center center',
                /* drop-shadow follows the notched silhouette. */
                filter: 'drop-shadow(10px 14px 14px rgba(15, 23, 42, 0.22))',
              }}
            >
              {/*
                Static dog-ear sheet — same open left-ear polygon as the live card,
                no animation. Tip + crease are just the folded corner graphics.
              */}
              <div
                className="absolute inset-0 overflow-hidden bg-zinc-100"
                style={{
                  clipPath:
                    'polygon(var(--cut-size) 0, 100% 0, 100% 100%, 0 100%, 0 var(--cut-size))',
                }}
              >
                <Noise
                  patternRefreshInterval={0}
                  patternAlpha={22}
                  className="mix-blend-multiply opacity-40"
                />
                {/*
                  Line art on the under-sheet's left half — visible in the left
                  panel when the live card is folded away, and in tilt peeks.
                */}
                <img
                  src={`${baseUrl}vectors/home-underlay-lineart.png`}
                  alt=""
                  draggable={false}
                  width={758}
                  height={815}
                  decoding="async"
                  data-boot-critical=""
                  className="pointer-events-none absolute top-[8%] left-[3%] w-[56%] max-w-none select-none object-contain opacity-80 md:top-[6%] md:w-[50%] lg:w-[46%]"
                />
              </div>
              <span
                className="absolute top-0 left-0 z-10 bg-white"
                style={{
                  width: 'var(--cut-size)',
                  height: 'var(--cut-size)',
                  clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
                }}
              />
            </div>
          ) : null}

          {!isMdUp ? (
            /*
              Mobile: upright full-card Y-flip. Front is the live sheet; back is
              the former underlay grain with line art in the upper half.
            */
            <div
              id="profile-card-panel"
              className={`profile-card-mobile-flip relative z-10 ${
                leftEarOpen ? 'profile-card-stage--left-ear-open' : ''
              } ${earOpen ? 'profile-card-stage--ear-open' : ''} ${
                foldInstant ? 'profile-card-stage--fold-instant' : ''
              }`}
            >
              <div
                className={`profile-card-mobile-flip__inner ${folded ? 'is-flipped' : ''} ${
                  foldInstant ? 'is-instant' : ''
                }`}
                onTransitionEnd={handleFoldTransitionEnd}
              >
                <div
                  className="profile-card-mobile-flip__face profile-card-mobile-flip__face--front"
                  aria-hidden={folded}
                >
                  <DogEarHit folded={false} onToggle={toggleFold} mode="flip" />
                  {renderFrontSheet({
                    motion: true,
                    clipPrefix: 'sheet-',
                    showIllustration: true,
                  })}
                </div>
                <div
                  className="profile-card-mobile-flip__face profile-card-mobile-flip__face--back"
                  aria-hidden={!folded}
                >
                  {/*
                    Grain sheet clips a top-right notch as the ear opens. Tip
                    matches the back fill so there is no white triangle — only
                    the dashed crease + page showing through the cut.
                  */}
                  <div
                    className="profile-card-mobile-back-sheet absolute inset-0 overflow-hidden"
                    style={{ background: PROFILE_CARD_MOBILE_BACK }}
                  >
                    <Noise
                      patternRefreshInterval={0}
                      patternAlpha={22}
                      className="mix-blend-multiply opacity-40"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 flex h-[58%] items-start justify-center px-3 pt-3">
                      <img
                        src={`${baseUrl}vectors/home-underlay-lineart.png`}
                        alt=""
                        draggable={false}
                        width={758}
                        height={815}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full max-w-none select-none object-contain object-top opacity-80"
                      />
                    </div>
                    <ProfileCardBackWipMark />
                  </div>
                  <DogEarHit folded onToggle={toggleFold} mode="flip" />
                  <DogEarMark corner="top-right" tipColor={PROFILE_CARD_MOBILE_BACK} />
                </div>
              </div>
            </div>
          ) : (
            /*
              Left-to-right fold: both halves share the same interior. The left leaf
              peels around the midline; after the flip the left stage is empty page
              background and the right stage is covered by the paper underside.
            */
            <div
              className="relative z-10"
              style={{
                transform: `rotate(${cardTiltDeg}deg)`,
                transformOrigin: 'center center',
              }}
            >
              <div
                id="profile-card-panel"
                className={`profile-card-stage relative [perspective:1600px] ${
                  folded ? 'profile-card-stage--folded' : ''
                } ${foldSettled ? 'profile-card-stage--underside-settled' : ''} ${
                  earOpen ? 'profile-card-stage--ear-open' : ''
                } ${leftEarOpen ? 'profile-card-stage--left-ear-open' : ''} ${
                  holdRightHalf ? 'profile-card-stage--hold-right-half' : ''
                } ${foldInstant ? 'profile-card-stage--fold-instant' : ''}`}
              >
                <DogEarHit folded={folded} onToggle={toggleFold} />

                {/* Residual sheet: under the leaf while flipping; ear-peek above after settle. */}
                <div className="profile-card-pane profile-card-pane--right" aria-hidden={folded}>
                  <div className="profile-card-pane__content">
                    {renderFrontSheet({
                      motion: true,
                      clipPrefix: 'sheet-',
                      showIllustration: true,
                    })}
                  </div>
                </div>

                {/* Left folding leaf — stays mounted so the peel animation remains visible. */}
                <div
                  className="profile-card-fold"
                  aria-hidden="true"
                  onTransitionEnd={handleFoldTransitionEnd}
                >
                  <div className="profile-card-fold__face profile-card-fold__face--front">
                    <div className="profile-card-pane__content">
                      {renderFrontSheet({
                        motion: false,
                        clipPrefix: 'fold-',
                        showIllustration: !foldSettled,
                      })}
                    </div>
                  </div>
                  <div className="profile-card-fold__face profile-card-fold__face--back">
                    <DogEarMark corner="top-right" />
                    <ProfileCardBackWipMark />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {import.meta.env.DEV ? (
        <ProfileIllustrationTuner
          knobs={illustrationKnobs}
          activeBreakpoint={illustrationBreakpoint}
          onChange={(next) => {
            setIllustrationKnobs(next);
            saveProfileIllustrationKnobs(next);
          }}
          onReset={() => {
            const next = structuredClone(PROFILE_ILLUSTRATION_DEFAULTS);
            setIllustrationKnobs(next);
            saveProfileIllustrationKnobs(next);
          }}
        />
      ) : null}
    </div>
  );
}
