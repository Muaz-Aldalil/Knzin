'use client';

import React, { useEffect, useRef } from 'react';
import {
  bindIconTrigger,
  clamp,
  r2,
  registerIconStage,
  spring,
  stepSpring,
  tween,
  tweenDone,
  tweenSet,
  tweenVal,
} from '@/lib/hairline-engine';

export interface HairlineIconProps extends React.SVGProps<SVGSVGElement> {
  /** How strongly the icon answers the pointer (0..1). Default 0.65. */
  intensity?: number;
  /** Enables/disables pointer/focus spring animation. Default true. */
  animated?: boolean;
}

interface MotionState {
  nx: number;
  ny: number;
  wholeLift: number;
  wholeShiftX: number;
  wholeTilt: number;
  p: number;
  s: number;
  t0: number;
  t1: number;
  t2: number;
}

interface IconRefs {
  whole: SVGGElement | null;
  primary: SVGGElement | null;
  secondary: SVGGElement | null;
  tertiary: SVGGElement | null;
}

interface UseHairlineIconConfig {
  intensity?: number;
  animated?: boolean;
  primaryK?: number;
  primaryC?: number;
  secondaryK?: number;
  secondaryC?: number;
  activeBoost?: boolean;
  apply: (m: MotionState, refs: IconRefs) => void;
}

function useHairlineIconParts(config: UseHairlineIconConfig) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const wholeRef = useRef<SVGGElement | null>(null);
  const primaryRef = useRef<SVGGElement | null>(null);
  const secondaryRef = useRef<SVGGElement | null>(null);
  const tertiaryRef = useRef<SVGGElement | null>(null);
  const applyRef = useRef(config.apply);

  useEffect(() => {
    applyRef.current = config.apply;
  });

  const {
    intensity = 0.65,
    animated = true,
    primaryK = 125,
    primaryC = 12,
    secondaryK = 90,
    secondaryC = 9,
    activeBoost = false,
  } = config;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !animated) return;

    const scale = clamp(intensity, 0.1, 1) / 0.65;
    const wholeLift = spring(0, { k: 150, c: 15, eps: 0.005 });
    const wholeShiftX = spring(0, { k: 135, c: 15, eps: 0.005 });
    const wholeTilt = spring(0, { k: 130, c: 14, eps: 0.005 });
    const primary = spring(activeBoost ? 1 : 0, { k: primaryK, c: primaryC, eps: 0.003 });
    const secondary = spring(activeBoost ? 1 : 0, { k: secondaryK, c: secondaryC, eps: 0.003 });
    const tw0 = tween(activeBoost ? 1 : 0, 420);
    const tw1 = tween(activeBoost ? 1 : 0, 420);
    const tw2 = tween(activeBoost ? 1 : 0, 420);

    let lastNx = 0;
    let lastNy = 0;
    let hovered = false;

    const stage = registerIconStage(svg, (dt, now) => {
      const m1 = stepSpring(wholeLift, dt);
      const m2 = stepSpring(wholeShiftX, dt);
      const m3 = stepSpring(wholeTilt, dt);
      const m4 = stepSpring(primary, dt);
      const m5 = stepSpring(secondary, dt);
      const twMoving = !tweenDone(tw0, now) || !tweenDone(tw1, now) || !tweenDone(tw2, now);

      applyRef.current(
        {
          nx: lastNx,
          ny: lastNy,
          wholeLift: wholeLift.x,
          wholeShiftX: wholeShiftX.x,
          wholeTilt: wholeTilt.x,
          p: primary.x,
          s: secondary.x,
          t0: tweenVal(tw0, now),
          t1: tweenVal(tw1, now),
          t2: tweenVal(tw2, now),
        },
        {
          whole: wholeRef.current,
          primary: primaryRef.current,
          secondary: secondaryRef.current,
          tertiary: tertiaryRef.current,
        }
      );

      return m1 || m2 || m3 || m4 || m5 || twMoving;
    });

    const cleanup = bindIconTrigger(svg, {
      onMove: (nx, ny) => {
        const now = performance.now();
        lastNx = nx;
        lastNy = ny;
        if (!hovered) {
          hovered = true;
          tweenSet(tw0, 1 * scale, now, 0);
          tweenSet(tw1, 1 * scale, now, 45);
          tweenSet(tw2, 1 * scale, now, 90);
        }
        wholeLift.t = (-1.1 + ny * 0.45) * scale;
        wholeShiftX.t = nx * 0.85 * scale;
        wholeTilt.t = nx * 4.5 * scale;
        primary.t = (1 - ny * 0.18) * scale;
        secondary.t = (1 + nx * 0.22) * scale;
        stage.wake();
      },
      onDown: (nx, ny) => {
        const now = performance.now();
        lastNx = nx;
        lastNy = ny;
        hovered = true;
        wholeLift.t = -0.4 * scale;
        primary.t = 1.28 * scale;
        secondary.t = 1.32 * scale;
        tweenSet(tw0, 1.2 * scale, now, 0);
        tweenSet(tw1, 1.2 * scale, now, 25);
        tweenSet(tw2, 1.2 * scale, now, 50);
        stage.wake();
      },
      onLeave: () => {
        const now = performance.now();
        hovered = false;
        lastNx = 0;
        lastNy = 0;
        wholeLift.t = 0;
        wholeShiftX.t = 0;
        wholeTilt.t = 0;
        primary.t = 0;
        secondary.t = 0;
        tweenSet(tw0, 0, now, 60);
        tweenSet(tw1, 0, now, 30);
        tweenSet(tw2, 0, now, 0);
        stage.wake();
      },
    });

    return () => {
      cleanup();
      stage.unregister();
    };
  }, [animated, intensity, primaryK, primaryC, secondaryK, secondaryC, activeBoost]);

  return { svgRef, wholeRef, primaryRef, secondaryRef, tertiaryRef };
}

function setTransform(el: SVGGElement | null, value: string) {
  if (!el) return;
  el.setAttribute('transform', value);
}

function applyWholeTransform(whole: SVGGElement | null, m: MotionState) {
  if (!whole) return;
  if (
    Math.abs(m.wholeShiftX) < 0.02 &&
    Math.abs(m.wholeLift) < 0.02 &&
    Math.abs(m.wholeTilt) < 0.05
  ) {
    whole.removeAttribute('transform');
    return;
  }
  whole.setAttribute(
    'transform',
    `translate(${r2(m.wholeShiftX)}, ${r2(m.wholeLift)}) rotate(${r2(m.wholeTilt)} 12 12)`
  );
}

// ============================================================================
// 1. HairlineWalletIcon — Isometric 3D Wallet + Hinged Clasp Flap + Rising Bills
// ============================================================================
export function HairlineWalletIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef, tertiaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Bills rise in staggered wave out of the top slot
      setTransform(refs.secondary, `translate(${r2(m.t0 * 0.4)}, ${r2(m.t0 * -2.3)})`);
      setTransform(refs.tertiary, `translate(${r2(m.t1 * -0.5)}, ${r2(m.t1 * -1.7)})`);
      // Clasp flap swings outward/upward
      setTransform(
        refs.primary,
        `translate(${r2(m.p * 1.1)}, ${r2(m.p * -0.9)}) rotate(${r2(m.p * -8)} 15 13)`
      );
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="wallet"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        {/* Staggered Bill 1 (Back) */}
        <g ref={tertiaryRef} data-icon-part="tertiary">
          <path d="M5.5 7.2 L16.2 4.6 L18.2 6.8" opacity="0.72" />
        </g>
        {/* Staggered Bill 2 (Front) */}
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M4.5 8.2 L17.6 5.6 L19.2 8.2" />
        </g>
        {/* Isometric Wallet Base Body */}
        <path d="M3 8.5 L18.5 6.8 C19.9 6.6 21 7.7 21 9.1 V18.2 C21 19.6 19.8 20.8 18.4 20.9 L4.8 21.5 C3.8 21.5 3 20.7 3 19.7 Z" />
        <path d="M3 8.5 C3 7.3 4 6.3 5.2 6.2 L16.5 5.2" opacity="0.65" />
        {/* Hinged Isometric Clasp Flap & Coin Stud */}
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M15.2 11.8 L21.4 11.3 V15.8 L15.2 16.3 C14 16.4 13.1 15.5 13.1 14.3 C13.1 13 14 11.9 15.2 11.8 Z" />
          <circle cx="15.6" cy="14.1" r="0.9" fill="currentColor" stroke="none" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 2. HairlineTicketIcon — Isometric Raffle Ticket + Articulated Stub + Emblem
// ============================================================================
export function HairlineTicketIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Perforated stub hinges and separates slightly along perforation line
      setTransform(
        refs.primary,
        `translate(${r2(m.p * 1.4)}, ${r2(m.p * -1.3)}) rotate(${r2(m.p * 9)} 15 12)`
      );
      // Inner serial lines / star lift with parallax
      setTransform(refs.secondary, `translate(${r2(m.s * -0.5)}, ${r2(m.s * -1.1)})`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="ticket"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        {/* Main Isometric Ticket Body (Left/Lower Section) */}
        <path d="M14.8 5.2 L4.2 7.2 C3.4 7.4 2.8 8.1 2.8 9 V11.2 C4.1 11.2 5.1 12.2 5.1 13.5 C5.1 14.8 4.1 15.8 2.8 15.8 V18 C2.8 18.9 3.5 19.6 4.4 19.4 L14.8 17.4" />
        {/* Perforation Crease */}
        <path d="M14.8 7.5 V9.2 M14.8 11.2 V12.9 M14.8 14.8 V16.2" opacity="0.65" />
        {/* Inner Serial Lines */}
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M7.2 11.2 L11.8 10.3" />
          <path d="M7.2 14.4 L10.6 13.7" opacity="0.75" />
        </g>
        {/* Articulated Perforated Ticket Stub (Right Section) */}
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M14.8 5.2 L19.6 4.3 C20.5 4.1 21.2 4.8 21.2 5.7 V7.9 C19.9 7.9 18.9 8.9 18.9 10.2 C18.9 11.5 19.9 12.5 21.2 12.5 V14.7 C21.2 15.6 20.6 16.3 19.8 16.5 L14.8 17.4" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 3. HairlineBellIcon — Isometric Bell Dome + Delayed Spring Clapper + Waves
// ============================================================================
export function HairlineBellIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  isRinging = false,
  ...props
}: HairlineIconProps & { isRinging?: boolean }) {
  const { svgRef, wholeRef, primaryRef, secondaryRef, tertiaryRef } = useHairlineIconParts({
    intensity,
    animated,
    primaryK: 145,
    primaryC: 9,
    secondaryK: 75,
    secondaryC: 6,
    activeBoost: isRinging,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Bell dome swings from top crown pivot (12, 4)
      const domeAngle = m.p * 13 + m.nx * 5;
      setTransform(refs.primary, `rotate(${r2(domeAngle)} 12 4.5)`);
      // Clapper lags & overshoots on softer spring (secondary follow-through)
      const clapperAngle = m.s * 19 + m.nx * 7;
      setTransform(
        refs.secondary,
        `translate(${r2(m.s * 0.9)}, ${r2(m.p * -0.4)}) rotate(${r2(clapperAngle)} 12 5)`
      );
      // Acoustic chime arcs spread outward on hover
      setTransform(
        refs.tertiary,
        `translate(12 10) scale(${r2(1 + m.t0 * 0.14)}) translate(-12 -10)`
      );
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="bell"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        {/* Isometric Acoustic Chime Arcs */}
        <g ref={tertiaryRef} data-icon-part="tertiary">
          <path d="M4.2 8.5 C3.4 9.8 3.2 11.3 3.5 12.8" opacity="0.55" />
          <path d="M19.8 7.5 C20.6 8.8 20.8 10.3 20.5 11.8" opacity="0.55" />
        </g>
        {/* Swinging Bell Dome & Isometric Elliptical Rim */}
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M10.5 3.6 C10.5 2.8 11.2 2.2 12 2.2 C12.8 2.2 13.5 2.8 13.5 3.6" />
          <path d="M6.4 10.2 C6.4 6.8 8.9 4.2 12 4.2 C15.1 4.2 17.6 6.8 17.6 10.2 C17.6 13.7 19.1 15.4 19.6 16.3 L4.4 17.1 C4.9 16.1 6.4 14.1 6.4 10.2 Z" />
          <path d="M4.4 17.1 C8.8 18.2 15.2 17.9 19.6 16.3" />
        </g>
        {/* Hanging Clapper Sphere (Follow-through spring) */}
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M9.8 18.2 C10.2 19.8 11.1 20.8 12.2 20.7 C13.3 20.6 14.1 19.5 14.3 17.9" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 4. HairlineHomeIcon — Isometric Vocational Courses Mortarboard + Skullcap Plinth + Swinging Tassel
// ============================================================================
export function HairlineHomeIcon({
  className = 'w-5 h-5',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Isometric diamond mortarboard cap top lifts & tilts above the skullcap plinth
      setTransform(
        refs.primary,
        `translate(${r2(m.nx * 0.65)}, ${r2(m.p * -2.2)}) rotate(${r2(m.nx * 3.8)} 12 9.8)`
      );
      // Hanging tassel cord & drop lift with the board and swing out on follow-through spring
      setTransform(
        refs.secondary,
        `translate(${r2(m.nx * 0.65)}, ${r2(m.p * -2.2)}) rotate(${r2(m.s * -16 + m.nx * 6)} 19.6 11.4)`
      );
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="courses"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        {/* Isometric Academy Skullcap & Course Base Plinth */}
        <path d="M5.6 12.2 V16.8 C5.6 18.7 8.5 20.2 12 20.2 C15.5 20.2 18.4 18.7 18.4 16.8 V12.2" />
        <path d="M8.6 17.3 C10.4 18.1 13.6 18.1 15.4 17.3" opacity="0.55" />
        {/* Lifting Isometric Diamond Mortarboard Top & Center Button */}
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M2 9.8 L12 4.8 L22 9.8 L12 14.8 Z" />
          <path d="M12 9.8 L19.6 11.4" opacity="0.85" />
          <circle cx="12" cy="9.8" r="0.65" fill="currentColor" />
        </g>
        {/* Swinging Tassel Cord & Flared Tassel Drop */}
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M19.6 11.4 V16.2" />
          <path d="M18.5 17.8 L19.6 16 L20.7 17.8" />
        </g>
      </g>
    </svg>
  );
}

export const HairlineCoursesIcon = HairlineHomeIcon;

// ============================================================================
// 5. HairlineTrophyIcon — Isometric Pedestal Plinth + Lifting Chalice + Star
// ============================================================================
export function HairlineTrophyIcon({
  className = 'w-5 h-5',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Trophy chalice cup lifts off the pedestal plinth
      setTransform(
        refs.primary,
        `translate(${r2(m.nx * 0.7)}, ${r2(m.p * -2.1)}) rotate(${r2(m.nx * 4)} 12 10)`
      );
      // Victory emblem inside/above cup rises higher on secondary spring
      setTransform(refs.secondary, `translate(${r2(m.nx * 1.1)}, ${r2(m.s * -3.2)})`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="trophy"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        {/* Isometric Stepped Pedestal Base */}
        <path d="M7.2 20.2 L12 21.8 L16.8 20.2 L12 18.6 Z" />
        <path d="M12 15.2 V18.8" />
        {/* Lifting Chalice Cup & Twin Handles */}
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M6.8 4.2 H17.2 V9.4 C17.2 12.5 14.9 15 12 15 C9.1 15 6.8 12.5 6.8 9.4 Z" />
          <path d="M6.8 5.8 H4.5 C3.7 5.8 3.2 6.5 3.2 7.3 C3.2 9.2 4.7 10.8 6.8 11" />
          <path d="M17.2 5.8 H19.5 C20.3 5.8 20.8 6.5 20.8 7.3 C20.8 9.2 19.3 10.8 17.2 11" />
        </g>
        {/* Rising Crown Sparkle / Rim Highlight */}
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M12 6.8 V9.8 M10.5 8.3 H13.5" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 6. HairlineBookOpenIcon — Isometric Open Book + Riffle Pages + Bookmark
// ============================================================================
export function HairlineBookOpenIcon({
  className = 'w-5 h-5',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef, tertiaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Left page & Right page fan upward from spine (12, 19) like Hairline riffle.ts
      setTransform(
        refs.primary,
        `translate(0, ${r2(m.t0 * -1.4)}) rotate(${r2(m.p * -6)} 12 18)`
      );
      setTransform(
        refs.secondary,
        `translate(0, ${r2(m.t1 * -1.4)}) rotate(${r2(m.p * 6)} 12 18)`
      );
      // Floating study lines / bookmark rise higher
      setTransform(refs.tertiary, `translate(0, ${r2(m.t2 * -2.4)})`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="book-open"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        {/* Center Spine */}
        <path d="M12 6.2 V20.2" />
        {/* Left Isometric Page Wing */}
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M12 6.2 C9.6 4.6 6.2 4.4 2.8 5.4 V18.6 C6.2 17.6 9.6 17.8 12 19.6" />
          <path d="M5.4 9.2 C7.3 8.8 9 9 10.2 9.7" opacity="0.65" />
        </g>
        {/* Right Isometric Page Wing */}
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M12 6.2 C14.4 4.6 17.8 4.4 21.2 5.4 V18.6 C17.8 17.6 14.4 17.8 12 19.6" />
          <path d="M18.6 9.2 C16.7 8.8 15 9 13.8 9.7" opacity="0.65" />
        </g>
        {/* Rising Bookmark Tab */}
        <g ref={tertiaryRef} data-icon-part="tertiary">
          <path d="M15.8 4.8 V12.6" opacity="0.75" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 7. HairlineUserIcon — Isometric Bust Plinth + Pointer-Tracking Head Sphere
// ============================================================================
export function HairlineUserIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Head sphere lifts and turns toward pointer (like Hairline query.ts)
      setTransform(
        refs.primary,
        `translate(${r2(m.nx * 1.2 + m.p * 0.3)}, ${r2(m.p * -1.8 + m.ny * 0.6)})`
      );
      // Shoulder plinth rises with subtle follow-through
      setTransform(refs.secondary, `translate(0, ${r2(m.s * -0.7)})`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="user"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        {/* Isometric Shoulder Plinth */}
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M4.2 19.6 C4.2 16.2 7.6 14 12 14 C16.4 14 19.8 16.2 19.8 19.6 L12 21.4 Z" />
        </g>
        {/* Articulated Head Sphere */}
        <g ref={primaryRef} data-icon-part="primary">
          <circle cx="12" cy="8.2" r="3.9" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 8. HairlineMoreIcon — Three Isometric Keycap Tiles with Staggered Ripple
// ============================================================================
export function HairlineMoreIcon({
  className = 'w-5 h-5',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef, tertiaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Three isometric tiles ripple upward in sequence (0ms, 45ms, 90ms) like Hairline keyboard.ts
      setTransform(refs.primary, `translate(0, ${r2(m.t0 * -2.4)})`);
      setTransform(refs.secondary, `translate(0, ${r2(m.t1 * -2.8)})`);
      setTransform(refs.tertiary, `translate(0, ${r2(m.t2 * -2.4)})`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="more"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        <g ref={primaryRef} data-icon-part="primary">
          <rect x="3.2" y="10.2" width="3.6" height="3.6" rx="1.1" />
        </g>
        <g ref={secondaryRef} data-icon-part="secondary">
          <rect x="10.2" y="10.2" width="3.6" height="3.6" rx="1.1" />
        </g>
        <g ref={tertiaryRef} data-icon-part="tertiary">
          <rect x="17.2" y="10.2" width="3.6" height="3.6" rx="1.1" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 9. HairlineShieldIcon — Exploded Isometric Shield Plates + Crest Checkmark
// ============================================================================
export function HairlineShieldIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Front shield layer separates in isometric space (like Hairline exploded.ts)
      setTransform(refs.primary, `translate(${r2(m.p * 0.9)}, ${r2(m.p * -1.4)})`);
      // Checkmark emblem rises even further forward
      setTransform(refs.secondary, `translate(${r2(m.s * 1.4)}, ${r2(m.s * -2.2)})`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="shield"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        {/* Back Isometric Shield Plate */}
        <path
          d="M12 2.8 L4.6 5.8 V11.4 C4.6 16.5 7.7 20.4 12 21.8 C16.3 20.4 19.4 16.5 19.4 11.4 V5.8 Z"
          opacity="0.45"
        />
        {/* Front Exploding Shield Plate */}
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M12 3.2 L5.2 6 V11.4 C5.2 16.2 8.1 19.9 12 21.2 C15.9 19.9 18.8 16.2 18.8 11.4 V6 Z" />
        </g>
        {/* Crest Checkmark */}
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M9.2 12.2 L11.1 14.1 L15.1 9.9" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 10. HairlineGlobeIcon — Isometric Gimbal Globe + Counter-Tilting Orbit Ring
// ============================================================================
export function HairlineGlobeIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Inner meridian rotates/tilts on spring (like Hairline dish.ts / turntable.ts)
      setTransform(
        refs.primary,
        `translate(${r2(m.nx * 0.9)}, ${r2(m.ny * 0.6)}) rotate(${r2(m.p * 18)} 12 12)`
      );
      // Equatorial ring tilts opposite
      setTransform(refs.secondary, `rotate(${r2(m.s * -14)} 12 12)`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="globe"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        <circle cx="12" cy="12" r="8.8" />
        <g ref={primaryRef} data-icon-part="primary">
          <ellipse cx="12" cy="12" rx="4.1" ry="8.8" />
        </g>
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M3.4 9.5 H20.6 M3.4 14.5 H20.6" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 11. HairlineSunIcon — Isometric Solar Disc + Radially Expanding Rays
// ============================================================================
export function HairlineSunIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Solar core lifts
      setTransform(
        refs.primary,
        `translate(12 12) scale(${r2(1 + m.p * 0.12)}) translate(-12 -12)`
      );
      // Rays rotate and expand outward
      setTransform(
        refs.secondary,
        `translate(12 12) rotate(${r2(m.s * 32)}) scale(${r2(1 + m.t0 * 0.12)}) translate(-12 -12)`
      );
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="sun"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        <g ref={primaryRef} data-icon-part="primary">
          <circle cx="12" cy="12" r="4.2" />
        </g>
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M12 2.4 V4.8 M12 19.2 V21.6 M2.4 12 H4.8 M19.2 12 H21.6 M5.2 5.2 L6.9 6.9 M17.1 17.1 L18.8 18.8 M18.8 5.2 L17.1 6.9 M6.9 17.1 L5.2 18.8" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 12. HairlineMoonIcon — Isometric Rocking Crescent + Staggered Stars
// ============================================================================
export function HairlineMoonIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef, tertiaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Crescent rocks on spring
      setTransform(refs.primary, `rotate(${r2(m.p * -15)} 12 12)`);
      // Stars rise in staggered wave
      setTransform(refs.secondary, `translate(0, ${r2(m.t0 * -2.2)})`);
      setTransform(refs.tertiary, `translate(0, ${r2(m.t1 * -1.8)})`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="moon"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M19.8 14.2 A8.2 8.2 0 1 1 9.8 4.2 A6.4 6.4 0 0 0 19.8 14.2 Z" />
        </g>
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M18.2 4.4 V6.8 M17 5.6 H19.4" />
        </g>
        <g ref={tertiaryRef} data-icon-part="tertiary">
          <circle cx="15" cy="8.2" r="0.7" fill="currentColor" stroke="none" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 13. HairlineSettingsIcon — Isometric Vault Dial Gear + Rising Axle Pin
// ============================================================================
export function HairlineSettingsIcon({
  className = 'w-5 h-5',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    primaryK: 95,
    primaryC: 10,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Outer mechanical gear turns like Hairline vault.ts dial
      setTransform(refs.primary, `rotate(${r2(m.p * 48 + m.nx * 14)} 12 12)`);
      // Inner axle core lifts
      setTransform(
        refs.secondary,
        `translate(12 12) scale(${r2(1 + m.s * 0.18)}) translate(-12 -12)`
      );
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="settings"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M12 2.6 L13.4 4.8 L16 4.1 L16.2 6.8 L18.9 7.5 L17.8 10 L19.8 12 L17.8 14 L18.9 16.5 L16.2 17.2 L16 19.9 L13.4 19.2 L12 21.4 L10.6 19.2 L8 19.9 L7.8 17.2 L5.1 16.5 L6.2 14 L4.2 12 L6.2 10 L5.1 7.5 L7.8 6.8 L8 4.1 L10.6 4.8 Z" />
        </g>
        <g ref={secondaryRef} data-icon-part="secondary">
          <circle cx="12" cy="12" r="3.1" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 14. HairlineGiftIcon — Isometric Gift Box + Lifting Ribbon Lid + Bow
// ============================================================================
export function HairlineGiftIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Gift box lid lifts clear of the box (like Hairline sieve.ts)
      setTransform(
        refs.primary,
        `translate(${r2(m.nx * 0.5)}, ${r2(m.p * -2.4)}) rotate(${r2(m.p * -5)} 12 8)`
      );
      // Ribbon bow loops spring higher
      setTransform(refs.secondary, `translate(${r2(m.nx * 0.8)}, ${r2(m.s * -3.1)})`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="gift"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        {/* Isometric Gift Box Base */}
        <path d="M4.8 11.2 V19.2 L12 21.6 L19.2 19.2 V11.2" />
        <path d="M12 11.2 V21.6" />
        {/* Lifting Isometric Lid */}
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M3.4 8.2 L12 6.2 L20.6 8.2 L12 11.2 Z" />
          <path d="M3.4 8.2 V11.2 L12 13.6 L20.6 11.2 V8.2" />
        </g>
        {/* Ribbon Bow Loops */}
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M12 6.8 C12 4.2 9.4 3.2 8.2 4.6 C7.1 5.9 9.2 7.2 12 6.8 Z" />
          <path d="M12 6.8 C12 4.2 14.6 3.2 15.8 4.6 C16.9 5.9 14.8 7.2 12 6.8 Z" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 15. HairlineUsersIcon — Twin Isometric Partner Nodes with Staggered Lift
// ============================================================================
export function HairlineUsersIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Front partner figure rises on t0
      setTransform(refs.primary, `translate(${r2(m.nx * 0.6)}, ${r2(m.t0 * -1.8)})`);
      // Partner 2 figure rises on staggered t1 (like Hairline hub.ts / branches.ts)
      setTransform(refs.secondary, `translate(${r2(m.p * 1.1)}, ${r2(m.t1 * -2.2)})`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="users"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        {/* Partner 2 (Back-Right) */}
        <g ref={secondaryRef} data-icon-part="secondary">
          <circle cx="16.4" cy="7.6" r="2.9" />
          <path d="M14.8 13.6 C17.9 13.6 20.6 15.3 20.6 18.2 L16.2 19.6" />
        </g>
        {/* Partner 1 (Front-Left) */}
        <g ref={primaryRef} data-icon-part="primary">
          <circle cx="9.2" cy="8.6" r="3.4" />
          <path d="M3.2 19.4 C3.2 16.3 5.9 14.4 9.2 14.4 C12.5 14.4 15.2 16.3 15.2 19.4 L9.2 21.2 Z" />
        </g>
      </g>
    </svg>
  );
}

// ============================================================================
// 16. HairlineLogInIcon & HairlineLogOutIcon — Isometric Portal + Gliding Arrow
// ============================================================================
export function HairlineLogInIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Arrow glides into the portal on spring
      setTransform(refs.primary, `translate(${r2(m.p * 2.4)}, 0)`);
      // Portal door frame opens slightly
      setTransform(refs.secondary, `translate(${r2(m.s * 0.6)}, ${r2(m.s * -0.5)})`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="login"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M13.5 4.2 L19.2 3.2 V19.8 L13.5 20.8" />
        </g>
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M3.2 12 H14.2 M10.4 8.2 L14.2 12 L10.4 15.8" />
        </g>
      </g>
    </svg>
  );
}

export function HairlineLogOutIcon({
  className = 'w-4 h-4',
  intensity,
  animated,
  ...props
}: HairlineIconProps) {
  const { svgRef, wholeRef, primaryRef, secondaryRef } = useHairlineIconParts({
    intensity,
    animated,
    apply: (m, refs) => {
      applyWholeTransform(refs.whole, m);
      // Arrow glides outward from portal
      setTransform(refs.primary, `translate(${r2(m.p * 2.5)}, 0)`);
      // Portal door frame recedes slightly
      setTransform(refs.secondary, `translate(${r2(m.s * -0.6)}, 0)`);
    },
  });

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-hairline-icon="logout"
      className={className}
      style={{ overflow: 'visible', ...props.style }}
      {...props}
    >
      <g ref={wholeRef} data-icon-part="whole">
        <g ref={secondaryRef} data-icon-part="secondary">
          <path d="M10.5 4.2 L4.8 3.2 V19.8 L10.5 20.8" />
        </g>
        <g ref={primaryRef} data-icon-part="primary">
          <path d="M9.5 12 H19.8 M16 8.2 L19.8 12 L16 15.8" />
        </g>
      </g>
    </svg>
  );
}
