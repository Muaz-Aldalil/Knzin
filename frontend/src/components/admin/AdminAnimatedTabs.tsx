'use client';

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface SliderMetrics {
  x: number;
  y: number;
  width: number;
  height: number;
  ready: boolean;
}

/**
 * Pure DOM/CSS transforming tab indicator hook matching the main page Courses section
 * (`CatalogClientView.tsx`). Supports both LTR and RTL (`start-0` offset math),
 * single-row scrollable tab bars, and multi-row wrapped flex/grid tab bars.
 */
export function useSlidingTabIndicator<T extends HTMLElement = HTMLDivElement>(
  activeKey: string | number,
  isAr?: boolean,
  deps: readonly unknown[] = []
) {
  const trackRef = useRef<T | null>(null);
  const prevKeyRef = useRef<string | number>(activeKey);
  const [sliderMetrics, setSliderMetrics] = useState<SliderMetrics>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  const measureActiveTab = useCallback(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return;

    const activeBtn = trackEl.querySelector<HTMLElement>(
      '[data-active-tab="true"], [aria-selected="true"], [data-state="active"]'
    );
    if (!activeBtn) {
      setSliderMetrics((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }

    const trackRect = trackEl.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();

    if (btnRect.width === 0 || btnRect.height === 0 || trackRect.width === 0) {
      return;
    }

    const computedDir =
      typeof window !== 'undefined'
        ? window.getComputedStyle(trackEl).direction
        : isAr
          ? 'rtl'
          : 'ltr';
    const isRtl = computedDir === 'rtl';

    // Because the pill uses logical `start-0` (`inset-inline-start: 0`) and `top-0`:
    // - In LTR (`inset-inline-start: 0`), the pill's (0,0) origin is the top-start (left) padding edge of `trackEl`.
    // - In RTL (`inset-inline-start: 0`), the pill's (0,0) origin is the top-start (right) padding edge of `trackEl`.
    // Measuring via `getBoundingClientRect()` guarantees exact visual alignment across flex, grid, and RTL/LTR layouts.
    const borderInline = trackEl.clientLeft || 0;
    const borderTop = trackEl.clientTop || 0;
    const scrollInline = trackEl.scrollLeft || 0;
    const scrollBlock = trackEl.scrollTop || 0;

    const x = isRtl
      ? Math.round(btnRect.right - (trackRect.right - borderInline) + scrollInline)
      : Math.round(btnRect.left - (trackRect.left + borderInline) + scrollInline);
    const y = Math.round(btnRect.top - (trackRect.top + borderTop) + scrollBlock);
    const width = Math.round(btnRect.width);
    const height = Math.round(btnRect.height);

    setSliderMetrics((prev) => {
      if (
        prev.ready &&
        prev.x === x &&
        prev.y === y &&
        prev.width === width &&
        prev.height === height
      ) {
        return prev;
      }
      return { x, y, width, height, ready: true };
    });
  }, [isAr]);

  useIsomorphicLayoutEffect(() => {
    measureActiveTab();

    const trackEl = trackRef.current;
    const activeBtn = trackEl?.querySelector<HTMLElement>(
      '[data-active-tab="true"], [aria-selected="true"], [data-state="active"]'
    );

    if (prevKeyRef.current !== activeKey) {
      prevKeyRef.current = activeKey;
      const scrollParent = trackEl?.parentElement;
      const isOverflowing =
        Boolean(trackEl && trackEl.scrollWidth > trackEl.clientWidth + 2) ||
        Boolean(scrollParent && scrollParent.scrollWidth > scrollParent.clientWidth + 2);
      if (activeBtn && isOverflowing && typeof activeBtn.scrollIntoView === 'function') {
        activeBtn.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center',
        });
      }
    }

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && trackEl) {
      resizeObserver = new ResizeObserver(() => {
        measureActiveTab();
      });
      resizeObserver.observe(trackEl);
      if (activeBtn) {
        resizeObserver.observe(activeBtn);
      }
    }

    if (trackEl) {
      trackEl.addEventListener('scroll', measureActiveTab, { passive: true });
    }
    window.addEventListener('resize', measureActiveTab, { passive: true });
    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      if (trackEl) {
        trackEl.removeEventListener('scroll', measureActiveTab);
      }
      window.removeEventListener('resize', measureActiveTab);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, isAr, measureActiveTab, ...deps]);

  return { trackRef, sliderMetrics, measureActiveTab };
}

export interface AdminSlidingPillProps {
  sliderMetrics: SliderMetrics;
  variant?: 'primary' | 'amber' | 'gold' | 'surface';
  roundedClassName?: string;
  className?: string;
  'data-testid'?: string;
}

const PILL_VARIANT_CLASSES: Record<NonNullable<AdminSlidingPillProps['variant']>, string> = {
  primary: 'bg-primary shadow-xs',
  amber: 'bg-amber-500 shadow-xs',
  gold: 'bg-brand-gold shadow-xs',
  surface: 'bg-surface border border-primary/50 shadow-xs',
};

/**
 * Hardware-accelerated transforming active tab pill indicator.
 */
export function AdminSlidingPill({
  sliderMetrics,
  variant = 'primary',
  roundedClassName = 'rounded-xl',
  className = '',
  'data-testid': testId = 'admin-sliding-tab-pill',
}: AdminSlidingPillProps) {
  return (
    <div
      aria-hidden="true"
      data-testid={testId}
      className={`pointer-events-none absolute start-0 top-0 z-10 ${roundedClassName} ${
        PILL_VARIANT_CLASSES[variant]
      } ${sliderMetrics.ready ? 'opacity-100' : 'opacity-0'} ${className}`}
      style={{
        width: `${sliderMetrics.width}px`,
        height: `${sliderMetrics.height}px`,
        transform: `translate3d(${sliderMetrics.x}px, ${sliderMetrics.y}px, 0)`,
        transition:
          'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), width 380ms cubic-bezier(0.22, 1, 0.36, 1), height 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
      }}
    />
  );
}

export interface AdminAnimatedContentProps {
  activeKey: string | number;
  orderedKeys?: readonly (string | number)[];
  isAr?: boolean;
  className?: string;
  'data-testid'?: string;
  children: React.ReactNode;
}

/**
 * Directional slide + fade content wrapper matching `CatalogClientView.tsx`
 * when switching tabs, filtering, or searching in the Admin Dashboard.
 */
export function AdminAnimatedContent({
  activeKey,
  orderedKeys,
  isAr = false,
  className = '',
  'data-testid': testId,
  children,
}: AdminAnimatedContentProps) {
  const prevKeyRef = useRef<string | number>(activeKey);
  const directionRef = useRef<'forward' | 'backward'>('forward');

  if (prevKeyRef.current !== activeKey) {
    if (orderedKeys && orderedKeys.length > 0) {
      const prevIdx = orderedKeys.indexOf(prevKeyRef.current);
      const nextIdx = orderedKeys.indexOf(activeKey);
      if (prevIdx !== -1 && nextIdx !== -1) {
        directionRef.current = nextIdx >= prevIdx ? 'forward' : 'backward';
      } else {
        directionRef.current = 'forward';
      }
    } else if (typeof activeKey === 'number' && typeof prevKeyRef.current === 'number') {
      directionRef.current = activeKey >= prevKeyRef.current ? 'forward' : 'backward';
    } else {
      directionRef.current =
        String(activeKey) >= String(prevKeyRef.current) ? 'forward' : 'backward';
    }
    prevKeyRef.current = activeKey;
  }

  const slideDirection = directionRef.current;

  return (
    <div
      key={String(activeKey)}
      data-testid={testId}
      data-slide-direction={slideDirection}
      className={`animate-in fade-in motion-reduce:animate-none ${className}`}
      style={
        {
          '--tw-enter-opacity': '0',
          '--tw-enter-translate-x':
            slideDirection === 'forward'
              ? isAr
                ? '-24px'
                : '24px'
              : isAr
                ? '24px'
                : '-24px',
          '--tw-enter-translate-y': '6px',
          '--tw-enter-scale': '0.992',
          '--tw-duration': '360ms',
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}
