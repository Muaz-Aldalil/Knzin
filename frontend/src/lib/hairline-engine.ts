/**
 * Hairline Icon Animation Engine for KNZiN
 *
 * Distilled directly from @lucasmarkes/hairline's internal core (`motion.ts`, `stage.ts`, `iso.ts`):
 * 1. 240Hz sub-stepped damped harmonic spring solver (`spring`, `stepSpring`) that sleeps at rest.
 * 2. Cubic-bezier lift interpolator (`EASE_LIFT = bezier(0.32, 0.72, 0, 1)`) & staggered `tween` for multi-part ripples.
 * 3. Shared single-`requestAnimationFrame` + `IntersectionObserver` loop (`registerIconStage`) so all icons on a page
 *    share one rAF loop and perform zero work when off-screen or settled.
 * 4. Parent-aware pointer & focus binding (`bindIconTrigger`) so hovering/focusing EITHER the icon itself OR
 *    its interactive container (`a`, `button`, `[role="button"]`, `[data-hairline-trigger]`) animates the icon.
 * 5. Isometric hinge & projection helpers (`hingeMatrix2D`, `clamp`, `lerp`) for true articulated line geometry.
 */

export interface HairlineSpring {
  x: number;
  v: number;
  t: number;
  k: number;
  c: number;
  m: number;
  eps: number;
}

export interface HairlineSpringOptions {
  k?: number;
  c?: number;
  m?: number;
  eps?: number;
}

export interface HairlineTween {
  from: number;
  to: number;
  t0: number;
  dur: number;
}

export const clamp = (v: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, v));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const rad = (deg: number): number => (deg * Math.PI) / 180;

export const r2 = (n: number): number => Math.round(n * 100) / 100;

let reducedMotionActive = false;

export function isReducedMotion(): boolean {
  return reducedMotionActive;
}

/**
 * Creates a damped harmonic spring state matching @lucasmarkes/hairline `motion.ts`.
 */
export function spring(x: number, opts: HairlineSpringOptions = {}): HairlineSpring {
  return {
    x,
    v: 0,
    t: x,
    k: opts.k ?? 100,
    c: opts.c ?? 18,
    m: opts.m ?? 1,
    eps: opts.eps ?? 0.01,
  };
}

/**
 * Advances a spring by `dt` seconds using 240Hz sub-stepping.
 * Returns `true` while moving, `false` once settled at target `t`.
 */
export function stepSpring(sp: HairlineSpring, dt: number): boolean {
  if (reducedMotionActive) {
    sp.x = sp.t;
    sp.v = 0;
    return false;
  }
  const steps = Math.max(1, Math.ceil(dt * 240));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const accel = (-sp.k * (sp.x - sp.t) - sp.c * sp.v) / sp.m;
    sp.v += accel * h;
    sp.x += sp.v * h;
  }
  if (Math.abs(sp.x - sp.t) < sp.eps && Math.abs(sp.v) < sp.eps * 10) {
    sp.x = sp.t;
    sp.v = 0;
    return false;
  }
  return true;
}

/**
 * Newton-Raphson + bisection cubic-bezier solver from @lucasmarkes/hairline `motion.ts`.
 */
export function bezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(u) - t;
      if (Math.abs(err) < 1e-5) break;
      const d = sampleDX(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }
    if (!(u >= 0 && u <= 1) || Math.abs(sampleX(u) - t) > 1e-4) {
      let lo = 0;
      let hi = 1;
      u = t;
      for (let i = 0; i < 24; i++) {
        if (sampleX(u) < t) lo = u;
        else hi = u;
        u = (lo + hi) / 2;
      }
    }
    return sampleY(u);
  };
}

/** Hairline's signature lift curve: fast articulation out, long gentle settle. */
export const EASE_LIFT = bezier(0.32, 0.72, 0, 1);

export function tween(v: number, dur = 520): HairlineTween {
  return { from: v, to: v, t0: -1e9, dur };
}

export function tweenVal(tw: HairlineTween, now: number): number {
  const p = clamp((now - tw.t0) / tw.dur, 0, 1);
  return tw.from + (tw.to - tw.from) * (reducedMotionActive ? 1 : EASE_LIFT(p));
}

export function tweenSet(tw: HairlineTween, to: number, now: number, delay = 0): void {
  if (tw.to === to) return;
  tw.from = tweenVal(tw, now);
  tw.to = to;
  tw.t0 = now + delay;
}

export function tweenDone(tw: HairlineTween, now: number): boolean {
  return reducedMotionActive || now >= tw.t0 + tw.dur;
}

/**
 * Computes an SVG `matrix(a, b, c, d, e, f)` string that articulates a hinged part
 * along the exact line passing through `h1 = [x1, y1]` and `h2 = [x2, y2]`.
 *
 * Points lying on the hinge line (`h1` and `h2`) remain 100% stationary (`delta = 0`),
 * while points perpendicular to the hinge line lift/swing in isometric space.
 */
export function hingeMatrix2D(
  h1: readonly [number, number],
  h2: readonly [number, number],
  openRatio: number,
  shearRatio = 0
): string {
  if (Math.abs(openRatio) < 1e-4 && Math.abs(shearRatio) < 1e-4) {
    return 'matrix(1 0 0 1 0 0)';
  }
  const dx = h2[0] - h1[0];
  const dy = h2[1] - h1[1];
  const len = Math.hypot(dx, dy) || 1;
  const c = dx / len;
  const s = dy / len;
  // Local basis: u = (c, s) along hinge H1->H2; v = (-s, c) perpendicular to hinge.
  // Transform in (u, v): u' = u + shearRatio * v, v' = (1 + openRatio) * v.
  const r4 = (n: number): number => Math.round(n * 10000) / 10000;
  const k = 1 + openRatio;
  const sh = shearRatio;
  const m00 = r4(c * c - sh * c * s + k * s * s);
  const m01 = r4(c * s + sh * c * c - k * c * s);
  const m10 = r4(s * c - sh * s * s - k * s * c);
  const m11 = r4(s * s + sh * s * c + k * c * c);
  const tx = r2(h1[0] - (m00 * h1[0] + m01 * h1[1]));
  const ty = r2(h1[1] - (m10 * h1[0] + m11 * h1[1]));
  return `matrix(${m00} ${m10} ${m01} ${m11} ${tx} ${ty})`;
}

// ============================================================================
// Shared Single-rAF Scheduler & IntersectionObserver (matches hairline/stage.ts)
// ============================================================================

interface RegisteredBoard {
  stage: Element;
  tick: (dt: number, now: number) => boolean;
  vis: boolean;
  awake: boolean;
}

let boards: RegisteredBoard[] = [];
const byStage = new Map<Element, Set<RegisteredBoard>>();
let rafId = 0;
let lastFrameTime = 0;
let observer: IntersectionObserver | null = null;
let mediaQuery: MediaQueryList | null = null;

function runFrame(): void {
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  let anyAwake = false;

  for (const b of boards.slice()) {
    if (b.vis && b.awake) {
      try {
        b.awake = Boolean(b.tick(dt, now));
      } catch (err) {
        b.awake = false;
        setTimeout(() => {
          throw err;
        });
      }
      anyAwake = anyAwake || b.awake;
    }
  }
  rafId = anyAwake ? requestAnimationFrame(runFrame) : 0;
}

function wakeBoard(b: RegisteredBoard): void {
  b.awake = true;
  if (!rafId && typeof window !== 'undefined') {
    lastFrameTime = performance.now();
    rafId = requestAnimationFrame(runFrame);
  }
}

function handleReducedMotionChange(): void {
  reducedMotionActive = Boolean(mediaQuery?.matches);
  boards.forEach(wakeBoard);
}

function ensureSchedulerStarted(): void {
  if (observer || typeof window === 'undefined') return;
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const set = byStage.get(entry.target);
          if (!set) continue;
          for (const b of set) {
            b.vis = entry.isIntersecting;
            if (b.vis) wakeBoard(b);
          }
        }
      },
      { rootMargin: '80px' }
    );
  }
  if (typeof window.matchMedia === 'function') {
    mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionActive = mediaQuery.matches;
    mediaQuery.addEventListener('change', handleReducedMotionChange);
  }
}

function stopSchedulerIfIdle(): void {
  if (rafId && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafId);
  }
  rafId = 0;
  observer?.disconnect();
  observer = null;
  mediaQuery?.removeEventListener('change', handleReducedMotionChange);
  mediaQuery = null;
}

export function registerIconStage(
  stage: Element,
  tick: (dt: number, now: number) => boolean
): { wake: () => void; unregister: () => void } {
  ensureSchedulerStarted();
  const board: RegisteredBoard = { stage, tick, vis: true, awake: true };
  boards.push(board);

  const peers = byStage.get(stage);
  if (peers) {
    for (const p of peers) board.vis = p.vis;
    peers.add(board);
    if (board.vis) wakeBoard(board);
  } else {
    byStage.set(stage, new Set([board]));
    observer?.observe(stage);
  }

  tick(0, typeof performance !== 'undefined' ? performance.now() : 0);
  let disposed = false;

  return {
    wake: () => {
      if (!disposed) wakeBoard(board);
    },
    unregister: () => {
      if (disposed) return;
      disposed = true;
      boards = boards.filter((x) => x !== board);
      const set = byStage.get(stage);
      if (set) {
        set.delete(board);
        if (!set.size) {
          byStage.delete(stage);
          observer?.unobserve(stage);
        }
      }
      if (!boards.length) stopSchedulerIfIdle();
    },
  };
}

export interface IconTriggerCallbacks {
  /** Called with normalized pointer coordinates `[-1..1, -1..1]` relative to the trigger center. */
  onMove: (normX: number, normY: number) => void;
  /** Called when the pointer presses/taps down on the trigger or icon. */
  onDown?: (normX: number, normY: number) => void;
  /** Called when pointer/focus leaves the trigger container and icon. */
  onLeave: () => void;
}

const DEFAULT_TRIGGER_SELECTOR =
  'a, button, [role="button"], [role="menuitem"], [data-hairline-trigger]';

/**
 * Binds pointer & keyboard focus listeners to BOTH the icon element and its interactive
 * parent container (if any), so hovering anywhere on the button/link/card or on the icon
 * itself animates the icon seamlessly.
 */
export function bindIconTrigger(
  iconEl: Element,
  callbacks: IconTriggerCallbacks,
  triggerSelector = DEFAULT_TRIGGER_SELECTOR
): () => void {
  const triggerEl = iconEl.closest(triggerSelector) ?? iconEl;
  let leaveTimer = 0;

  const getNormalizedCoords = (e: PointerEvent): [number, number] => {
    const rect = triggerEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return [0, 0];
    const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    return [nx, ny];
  };

  const handlePointerEnter = (e: Event) => {
    window.clearTimeout(leaveTimer);
    const [nx, ny] = getNormalizedCoords(e as PointerEvent);
    callbacks.onMove(nx, ny);
  };

  const handlePointerMove = (e: Event) => {
    window.clearTimeout(leaveTimer);
    const [nx, ny] = getNormalizedCoords(e as PointerEvent);
    callbacks.onMove(nx, ny);
  };

  const handlePointerDown = (e: Event) => {
    window.clearTimeout(leaveTimer);
    const pe = e as PointerEvent;
    const [nx, ny] = getNormalizedCoords(pe);
    if (callbacks.onDown) callbacks.onDown(nx, ny);
    else callbacks.onMove(nx, ny);
  };

  const handlePointerLeave = (e: Event) => {
    window.clearTimeout(leaveTimer);
    const pe = e as PointerEvent;
    const delay = pe.pointerType === 'mouse' ? 0 : 900;
    leaveTimer = window.setTimeout(() => {
      callbacks.onLeave();
    }, delay);
  };

  const handleFocusIn = () => {
    window.clearTimeout(leaveTimer);
    callbacks.onMove(0, -0.35);
  };

  const handleFocusOut = (e: Event) => {
    const fe = e as FocusEvent;
    if (!triggerEl.contains(fe.relatedTarget as Node | null)) {
      callbacks.onLeave();
    }
  };

  triggerEl.addEventListener('pointerenter', handlePointerEnter);
  triggerEl.addEventListener('pointermove', handlePointerMove);
  triggerEl.addEventListener('pointerdown', handlePointerDown);
  triggerEl.addEventListener('pointerleave', handlePointerLeave);
  triggerEl.addEventListener('focusin', handleFocusIn);
  triggerEl.addEventListener('focusout', handleFocusOut);

  return () => {
    window.clearTimeout(leaveTimer);
    triggerEl.removeEventListener('pointerenter', handlePointerEnter);
    triggerEl.removeEventListener('pointermove', handlePointerMove);
    triggerEl.removeEventListener('pointerdown', handlePointerDown);
    triggerEl.removeEventListener('pointerleave', handlePointerLeave);
    triggerEl.removeEventListener('focusin', handleFocusIn);
    triggerEl.removeEventListener('focusout', handleFocusOut);
  };
}
