import { useRef, useState, useEffect } from 'react';
import Matter from 'matter-js';
import './FallingText.css';

type FallingTone = 'red' | 'yellow' | 'blue';

type FallingWord =
  | string
  | {
      text: string;
      /** Fixed capsule tone; omit to fall back to index cycling. */
      tone?: FallingTone;
    };

interface FallingTextProps {
  text?: string;
  /** Pre-split chunks. Takes precedence over `text` so labels can contain spaces. */
  words?: FallingWord[];
  highlightWords?: string[];
  highlightClass?: string;
  trigger?: 'auto' | 'scroll' | 'click' | 'hover';
  gravity?: number;
  mouseConstraintStiffness?: number;
  fontSize?: string;
  chaosFactor?: number;
  interactive?: boolean;
}

type Pose = {
  x: number;
  y: number;
  angle: number;
};

type MatterBody = ReturnType<typeof Matter.Bodies.rectangle>;
type MatterEngine = ReturnType<typeof Matter.Engine.create>;

type WordBody = {
  elem: HTMLSpanElement;
  body: MatterBody;
  halfW: number;
  halfH: number;
};

const DEFAULT_HIGHLIGHT_WORDS: string[] = [];
const WORD_PILL_COLORS = ['word-red', 'word-yellow', 'word-blue'] as const;
const TONE_CLASS: Record<FallingTone, (typeof WORD_PILL_COLORS)[number]> = {
  red: 'word-red',
  yellow: 'word-yellow',
  blue: 'word-blue',
};
const LEGACY_PHYSICS_SPEED = 2;
const BASE_PHYSICS_DELTA = 1000 / 60;
const WORD_SEPARATOR = '\u0000';
const FLOOR_INSET = 16;
const NEAR_SPEED = 0.12;
const NEAR_ANGULAR = 0.025;
const NEAR_SETTLED_STEPS = 40;
const BAKE_MAX_STEPS = Math.round((8 * 1000) / BASE_PHYSICS_DELTA);
const BAKE_KEYFRAME_STRIDE = 2;
/*
  Baked playback freezes on a known final pose, so bounce/air-drag can be a
  bit livelier than the live settle path without leaving micro-jitter.
*/
const BODY_RESTITUTION = 0.5;
const BODY_FRICTION_AIR = 0.02;
const BODY_FRICTION = 0.35;
const BODY_SLEEP_THRESHOLD = 18;

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const normalizeFallingWord = (word: FallingWord, index: number) => {
  if (typeof word === 'string') {
    return {
      text: word,
      toneClass: WORD_PILL_COLORS[index % WORD_PILL_COLORS.length],
    };
  }
  return {
    text: word.text,
    toneClass: word.tone
      ? TONE_CLASS[word.tone]
      : WORD_PILL_COLORS[index % WORD_PILL_COLORS.length],
  };
};

const fallingWordsKey = (words: FallingWord[] | undefined) =>
  (words ?? [])
    .map(word => (typeof word === 'string' ? word : `${word.text}:${word.tone ?? ''}`))
    .join(WORD_SEPARATOR);

const poseTransform = (pose: Pose, halfW: number, halfH: number, snap = false) => {
  const tx = pose.x - halfW;
  const ty = pose.y - halfH;
  return `translate3d(${snap ? Math.round(tx) : tx}px, ${snap ? Math.round(ty) : ty}px, 0) rotate(${pose.angle}rad)`;
};

const readLocalLayout = (elem: HTMLSpanElement) => {
  const width = elem.offsetWidth;
  const height = elem.offsetHeight;
  return {
    x: elem.offsetLeft + width / 2,
    y: elem.offsetTop + height / 2,
    width,
    height,
  };
};

const createWordBodies = (
  wordSpans: NodeListOf<HTMLSpanElement>,
  chaosFactor: number,
): WordBody[] =>
  Array.from(wordSpans).map(elem => {
    const layout = readLocalLayout(elem);
    const body = Matter.Bodies.rectangle(layout.x, layout.y, layout.width, layout.height, {
      render: { fillStyle: 'transparent' },
      restitution: BODY_RESTITUTION,
      frictionAir: BODY_FRICTION_AIR,
      friction: BODY_FRICTION,
      sleepThreshold: BODY_SLEEP_THRESHOLD,
    });

    Matter.Body.setVelocity(body, {
      x: (Math.random() - 0.5) * 5 * chaosFactor,
      y: (Math.random() - 0.5) * 2 * chaosFactor,
    });
    Matter.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.05 * chaosFactor);

    return {
      elem,
      body,
      halfW: layout.width / 2,
      halfH: layout.height / 2,
    };
  });

const applyAbsoluteWordStyles = (wordBodies: WordBody[], poseFor: (word: WordBody) => Pose) => {
  wordBodies.forEach(word => {
    const pose = poseFor(word);
    word.elem.style.position = 'absolute';
    word.elem.style.left = '0';
    word.elem.style.top = '0';
    word.elem.style.margin = '0';
    word.elem.style.willChange = 'transform';
    word.elem.style.transform = poseTransform(pose, word.halfW, word.halfH);
  });
};

const clearWordStyles = (wordBodies: WordBody[]) => {
  wordBodies.forEach(({ elem }) => {
    elem.style.position = '';
    elem.style.left = '';
    elem.style.top = '';
    elem.style.margin = '';
    elem.style.transform = '';
    elem.style.willChange = '';
  });
};

const bakeWordTracks = (engine: MatterEngine, wordBodies: WordBody[]) => {
  const tracks = wordBodies.map(() => [] as Pose[]);
  let nearlySettledSteps = 0;
  let step = 0;

  const record = () => {
    wordBodies.forEach(({ body }, index) => {
      tracks[index].push({
        x: body.position.x,
        y: body.position.y,
        angle: body.angle,
      });
    });
  };

  record();

  while (step < BAKE_MAX_STEPS) {
    Matter.Engine.update(engine, BASE_PHYSICS_DELTA);
    step += 1;

    if (step % BAKE_KEYFRAME_STRIDE === 0) {
      record();
    }

    if (wordBodies.every(({ body }) => body.isSleeping)) {
      break;
    }

    const nearlySettled = wordBodies.every(
      ({ body }) =>
        body.isSleeping ||
        (body.speed < NEAR_SPEED && Math.abs(body.angularVelocity) < NEAR_ANGULAR),
    );
    nearlySettledSteps = nearlySettled ? nearlySettledSteps + 1 : 0;
    if (nearlySettledSteps >= NEAR_SETTLED_STEPS) {
      break;
    }
  }

  wordBodies.forEach(({ body }) => {
    Matter.Sleeping.set(body, true);
  });
  // Close with a final key even mid-stride so duration maps to real steps.
  if (step === 0 || step % BAKE_KEYFRAME_STRIDE !== 0) {
    record();
  }

  return { tracks, steps: Math.max(step, 1) };
};

const FallingText: React.FC<FallingTextProps> = ({
  text = '',
  words,
  highlightWords = DEFAULT_HIGHLIGHT_WORDS,
  highlightClass = 'highlighted',
  trigger = 'auto',
  gravity = 1,
  mouseConstraintStiffness = 0.2,
  fontSize = '1rem',
  chaosFactor = 1,
  interactive = true
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);

  const [effectStarted, setEffectStarted] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (!textRef.current) return;
    const chunks = (words ?? text.split(' ').filter(Boolean)).map(normalizeFallingWord);
    const newHTML = chunks
      .filter(({ text: label }) => Boolean(label))
      .map(({ text: label, toneClass }) => {
        const isHighlighted = highlightWords.some(hw => label.startsWith(hw));
        const classes = ['word', toneClass, isHighlighted ? highlightClass : '']
          .filter(Boolean)
          .join(' ');
        return `<span class="${classes}">${escapeHtml(label)}</span>`;
      })
      .join(' ');
    textRef.current.innerHTML = newHTML;
    // Hide until Matter has taken over, so the static layout is never painted.
    textRef.current.style.visibility = prefersReducedMotion ? '' : 'hidden';
  }, [text, fallingWordsKey(words), highlightWords, highlightClass, prefersReducedMotion]);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionPreference = () => setPrefersReducedMotion(motionQuery.matches);

    updateMotionPreference();
    motionQuery.addEventListener('change', updateMotionPreference);

    return () => motionQuery.removeEventListener('change', updateMotionPreference);
  }, []);

  useEffect(() => {
    if (trigger === 'auto') {
      const startEffect = () => setEffectStarted(true);
      const idleWindow = window as Window & {
        requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
        cancelIdleCallback?: (handle: number) => void;
      };

      if (idleWindow.requestIdleCallback && idleWindow.cancelIdleCallback) {
        const idleId = idleWindow.requestIdleCallback(startEffect, { timeout: 800 });
        return () => idleWindow.cancelIdleCallback?.(idleId);
      }

      const timeoutId = globalThis.setTimeout(startEffect, 250);
      return () => globalThis.clearTimeout(timeoutId);
    }
    if (trigger === 'scroll' && containerRef.current) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setEffectStarted(true);
            observer.disconnect();
          }
        },
        { threshold: 0.1 }
      );
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    }
  }, [trigger]);

  useEffect(() => {
    if (!effectStarted || prefersReducedMotion) return;

    const { Engine, World, Bodies, Mouse, MouseConstraint, Sleeping } = Matter;

    if (!containerRef.current || !textRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (width <= 0 || height <= 0) {
      return;
    }

    const engine = Engine.create();
    engine.enableSleeping = true;
    engine.timing.timeScale = 1;
    engine.world.gravity.y = gravity;

    const boundaryOptions = {
      isStatic: true,
      render: { fillStyle: 'transparent' }
    };
    const floor = Bodies.rectangle(width / 2, height - FLOOR_INSET + 25, width, 50, boundaryOptions);
    const leftWall = Bodies.rectangle(-25, height / 2, 50, height, boundaryOptions);
    const rightWall = Bodies.rectangle(width + 25, height / 2, 50, height, boundaryOptions);
    const ceiling = Bodies.rectangle(width / 2, -25, width, 50, boundaryOptions);

    const wordSpans = textRef.current.querySelectorAll<HTMLSpanElement>('.word');
    const wordBodies = createWordBodies(wordSpans, chaosFactor);

    applyAbsoluteWordStyles(wordBodies, word => ({
      x: word.body.position.x,
      y: word.body.position.y,
      angle: word.body.angle,
    }));

    // Reveal only after absolute transforms are applied, avoiding a first-frame flash.
    textRef.current.style.visibility = '';

    let disposed = false;
    let isInViewport = true;
    let stoppedAfterSettling = false;

    /*
      Homepage path: bake once at a fixed timestep, then replay on the compositor.
      Real-time Matter + style writes stay only for the interactive path.
    */
    if (!interactive) {
      World.add(engine.world, [
        floor,
        leftWall,
        rightWall,
        ceiling,
        ...wordBodies.map(wb => wb.body),
      ]);

      const bakeStartedAt = performance.now();
      const { tracks, steps } = bakeWordTracks(engine, wordBodies);
      if (import.meta.env.DEV) {
        console.debug(
          `[FallingText] baked ${tracks[0]?.length ?? 0} keys / ${steps} steps for ${wordBodies.length} words in ${(
            performance.now() - bakeStartedAt
          ).toFixed(1)}ms`,
        );
      }

      const duration = Math.max(
        BASE_PHYSICS_DELTA / LEGACY_PHYSICS_SPEED,
        (steps * BASE_PHYSICS_DELTA) / LEGACY_PHYSICS_SPEED,
      );

      const animations: Animation[] = [];
      let unfinished = 0;

      const finishPlayback = () => {
        if (stoppedAfterSettling) return;
        stoppedAfterSettling = true;
        wordBodies.forEach((word, index) => {
          const track = tracks[index];
          const finalPose = track?.[track.length - 1] ?? {
            x: word.body.position.x,
            y: word.body.position.y,
            angle: word.body.angle,
          };
          word.elem.style.transform = poseTransform(finalPose, word.halfW, word.halfH, true);
          word.elem.style.willChange = '';
        });
        animations.forEach(animation => {
          animation.cancel();
        });
      };

      const setPlaybackPaused = (paused: boolean) => {
        if (stoppedAfterSettling || disposed) return;
        animations.forEach(animation => {
          if (paused) {
            animation.pause();
          } else if (animation.playState !== 'finished') {
            animation.play();
          }
        });
      };

      wordBodies.forEach((word, index) => {
        const track = tracks[index] ?? [
          {
            x: word.body.position.x,
            y: word.body.position.y,
            angle: word.body.angle,
          },
        ];
        const keyframes = track.map((pose, keyIndex) => ({
          transform: poseTransform(
            pose,
            word.halfW,
            word.halfH,
            keyIndex === track.length - 1,
          ),
        }));
        const animation = word.elem.animate(keyframes, {
          duration,
          easing: 'linear',
          fill: 'forwards',
        });
        unfinished += 1;
        animation.addEventListener('finish', () => {
          unfinished -= 1;
          if (unfinished <= 0) {
            finishPlayback();
          }
        });
        animations.push(animation);
      });

      const syncPlaybackVisibility = () => {
        setPlaybackPaused(document.hidden || !isInViewport);
      };

      const handleVisibilityChange = () => {
        syncPlaybackVisibility();
      };

      const playbackObserver = new IntersectionObserver(([entry]) => {
        isInViewport = entry?.isIntersecting ?? true;
        syncPlaybackVisibility();
      });
      playbackObserver.observe(container);
      document.addEventListener('visibilitychange', handleVisibilityChange);
      syncPlaybackVisibility();

      return () => {
        disposed = true;
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        playbackObserver.disconnect();
        animations.forEach(animation => {
          animation.cancel();
        });
        clearWordStyles(wordBodies);
        World.clear(engine.world, false);
        Engine.clear(engine);
      };
    }

    const mouse = Mouse.create(container);
    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: {
        stiffness: mouseConstraintStiffness,
        render: { visible: false }
      }
    });

    World.add(engine.world, [
      floor,
      leftWall,
      rightWall,
      ceiling,
      mouseConstraint,
      ...wordBodies.map(wb => wb.body)
    ]);

    let animationFrameId: number | null = null;
    let lastFrameTime: number | null = null;
    let isPointerDown = false;
    let nearlySettledFrames = 0;

    const clearCompositorHints = () => {
      wordBodies.forEach(({ elem }) => {
        elem.style.willChange = '';
      });
    };

    const syncWordPositions = (snap = false) => {
      wordBodies.forEach(({ body, elem, halfW, halfH }) => {
        elem.style.transform = poseTransform(
          { x: body.position.x, y: body.position.y, angle: body.angle },
          halfW,
          halfH,
          snap,
        );
      });
    };

    const freezeSettledBodies = () => {
      wordBodies.forEach(({ body }) => {
        Sleeping.set(body, true);
      });
      syncWordPositions(true);
      stoppedAfterSettling = true;
      clearCompositorHints();
    };

    const clampBodyToContainer = (body: MatterBody) => {
      const correction = { x: 0, y: 0 };

      if (body.bounds.min.x < 0) {
        correction.x = -body.bounds.min.x;
      } else if (body.bounds.max.x > width) {
        correction.x = width - body.bounds.max.x;
      }

      if (body.bounds.min.y < 0) {
        correction.y = -body.bounds.min.y;
      } else if (body.bounds.max.y > height - FLOOR_INSET) {
        correction.y = height - FLOOR_INSET - body.bounds.max.y;
      }

      if (correction.x === 0 && correction.y === 0) return false;

      Matter.Body.translate(body, correction);

      // Only cancel velocity that is still pushing the body out of the canvas.
      // Keeping inward velocity preserves the original collision/fall response.
      const velocity = { x: body.velocity.x, y: body.velocity.y };
      if (correction.x > 0 && velocity.x < 0) velocity.x = 0;
      if (correction.x < 0 && velocity.x > 0) velocity.x = 0;
      if (correction.y > 0 && velocity.y < 0) velocity.y = 0;
      if (correction.y < 0 && velocity.y > 0) velocity.y = 0;
      Matter.Body.setVelocity(body, velocity);
      return true;
    };

    const clampBodiesToContainer = () => {
      let activeBodyWasClamped = false;

      wordBodies.forEach(({ body }) => {
        const wasClamped = clampBodyToContainer(body);
        if (wasClamped && body === mouseConstraint.body) {
          activeBodyWasClamped = true;
        }
      });

      if (activeBodyWasClamped && mouseConstraint.body && mouseConstraint.constraint.pointB) {
        mouse.position.x = mouseConstraint.body.position.x + mouseConstraint.constraint.pointB.x;
        mouse.position.y = mouseConstraint.body.position.y + mouseConstraint.constraint.pointB.y;
      }
    };

    const constrainMouseTarget = () => {
      const activeBody = mouseConstraint.body;
      const pointB = mouseConstraint.constraint.pointB;
      if (!isPointerDown || !activeBody || !pointB) return;

      const halfWidth = Math.max(
        activeBody.position.x - activeBody.bounds.min.x,
        activeBody.bounds.max.x - activeBody.position.x
      );
      const halfHeight = Math.max(
        activeBody.position.y - activeBody.bounds.min.y,
        activeBody.bounds.max.y - activeBody.position.y
      );
      const targetCenterX = mouse.position.x - pointB.x;
      const targetCenterY = mouse.position.y - pointB.y;
      const centerX = Math.max(halfWidth, Math.min(width - halfWidth, targetCenterX));
      const centerY = Math.max(halfHeight, Math.min(height - halfHeight, targetCenterY));

      mouse.position.x = centerX + pointB.x;
      mouse.position.y = centerY + pointB.y;
    };

    const stopAnimation = () => {
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
      lastFrameTime = null;
      clearCompositorHints();
    };

    const updateLoop = (time: number) => {
      animationFrameId = null;
      if (disposed || document.hidden || !isInViewport) return;

      const delta = lastFrameTime === null
        ? 1000 / 60
        : Math.min(time - lastFrameTime, 1000 / 30);
      lastFrameTime = time;

      if (!isPointerDown && mouse.button === 0) {
        mouse.button = -1;
        Mouse.clearSourceEvents(mouse);
      }
      constrainMouseTarget();
      // Preserve the committed double-speed simulation while keeping Matter's raw delta in range.
      engine.timing.timeScale = (delta * LEGACY_PHYSICS_SPEED) / BASE_PHYSICS_DELTA;
      Engine.update(engine, BASE_PHYSICS_DELTA);
      // Static walls/floor handle normal physics. Manual clamping is only
      // needed while dragging, when the mouse constraint can pull through them.
      if (isPointerDown) {
        clampBodiesToContainer();
        nearlySettledFrames = 0;
      }
      syncWordPositions();

      if (wordBodies.every(({ body }) => body.isSleeping)) {
        freezeSettledBodies();
        return;
      }

      /*
        Piles can micro-collide forever without hitting Matter's sleep flag.
        Once every body is near-still for a stretch, force-sleep and snap.
      */
      const nearlySettled = wordBodies.every(
        ({ body }) =>
          body.isSleeping ||
          (body.speed < NEAR_SPEED && Math.abs(body.angularVelocity) < NEAR_ANGULAR),
      );
      nearlySettledFrames = nearlySettled ? nearlySettledFrames + 1 : 0;
      if (nearlySettledFrames >= NEAR_SETTLED_STEPS) {
        freezeSettledBodies();
        return;
      }

      animationFrameId = window.requestAnimationFrame(updateLoop);
    };

    const startAnimation = () => {
      if (disposed || document.hidden || !isInViewport || animationFrameId !== null) return;

      stoppedAfterSettling = false;
      lastFrameTime = null;
      wordBodies.forEach(({ elem }) => {
        elem.style.willChange = 'transform';
      });
      animationFrameId = window.requestAnimationFrame(updateLoop);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      isPointerDown = true;
      try {
        container.setPointerCapture?.(event.pointerId);
      } catch {
        // Synthetic pointer events do not own a capturable pointer.
      }
      startAnimation();
    };

    const releasePointer = (pointerId?: number) => {
      isPointerDown = false;
      mouse.button = -1;
      Mouse.clearSourceEvents(mouse);

      if (pointerId !== undefined && container.hasPointerCapture?.(pointerId)) {
        container.releasePointerCapture(pointerId);
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      releasePointer(event.pointerId);
    };

    const handleWindowBlur = () => {
      releasePointer();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopAnimation();
      } else if (!stoppedAfterSettling) {
        startAnimation();
      }
    };

    const liveObserver = new IntersectionObserver(([entry]) => {
      isInViewport = entry?.isIntersecting ?? true;
      if (isInViewport && !stoppedAfterSettling) {
        startAnimation();
      } else {
        stopAnimation();
      }
    });
    liveObserver.observe(container);

    container.addEventListener('pointerdown', handlePointerDown);
    container.addEventListener('pointerup', handlePointerUp);
    container.addEventListener('pointercancel', handlePointerUp);
    container.addEventListener('lostpointercapture', handlePointerUp);
    document.addEventListener('pointerup', handlePointerUp);
    document.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    startAnimation();

    return () => {
      disposed = true;
      stopAnimation();
      liveObserver.disconnect();
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('pointercancel', handlePointerUp);
      container.removeEventListener('lostpointercapture', handlePointerUp);
      document.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releasePointer();

      container.removeEventListener('mousemove', mouse.mousemove);
      container.removeEventListener('mousedown', mouse.mousedown);
      container.removeEventListener('mouseup', mouse.mouseup);
      container.removeEventListener('wheel', mouse.mousewheel);
      container.removeEventListener('touchmove', mouse.mousemove);
      container.removeEventListener('touchstart', mouse.mousedown);
      container.removeEventListener('touchend', mouse.mouseup);
      Mouse.clearSourceEvents(mouse);

      clearWordStyles(wordBodies);
      World.clear(engine.world, false);
      Engine.clear(engine);
    };
  }, [effectStarted, prefersReducedMotion, gravity, mouseConstraintStiffness, chaosFactor, interactive]);

  const handleTrigger = () => {
    if (!effectStarted && (trigger === 'click' || trigger === 'hover')) {
      setEffectStarted(true);
    }
  };

  return (
    <div
      ref={containerRef}
      className="falling-text-container"
      data-interactive={interactive}
      onClick={trigger === 'click' ? handleTrigger : undefined}
      onMouseEnter={trigger === 'hover' ? handleTrigger : undefined}
      style={{
        position: 'relative',
        // Visible so settled / rotated glyphs are not sliced by the box edge.
        overflow: 'visible',
      }}
    >
      <div
        ref={textRef}
        className="falling-text-target"
        style={{
          fontSize: fontSize,
          lineHeight: 1.4
        }}
      />
    </div>
  );
};

export default FallingText;
