'use client';

import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

const Tabs = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>
>(({ dir, ...props }, ref) => {
  const [resolvedDir, setResolvedDir] = React.useState<'ltr' | 'rtl' | undefined>(dir);

  React.useEffect(() => {
    if (dir) {
      setResolvedDir(dir);
      return;
    }
    if (typeof document !== 'undefined') {
      const docDir =
        document.documentElement.getAttribute('dir') ||
        document.body.getAttribute('dir') ||
        window.getComputedStyle(document.documentElement).direction;
      setResolvedDir(docDir === 'rtl' ? 'rtl' : 'ltr');
    }
  }, [dir]);

  return <TabsPrimitive.Root ref={ref} dir={dir ?? resolvedDir} {...props} />;
});
Tabs.displayName = TabsPrimitive.Root.displayName;

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, children, ...props }, forwardedRef) => {
  const localRef = React.useRef<HTMLDivElement | null>(null);
  const [sliderMetrics, setSliderMetrics] = React.useState<{
    x: number;
    y: number;
    width: number;
    height: number;
    ready: boolean;
  }>({ x: 0, y: 0, width: 0, height: 0, ready: false });

  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      localRef.current = node;
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        (forwardedRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    },
    [forwardedRef]
  );

  const measureActiveTrigger = React.useCallback(() => {
    const trackEl = localRef.current;
    if (!trackEl) return;

    const activeBtn = trackEl.querySelector<HTMLElement>('[data-state="active"]');
    if (!activeBtn) {
      setSliderMetrics((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }

    const trackRect = trackEl.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();

    if (btnRect.width === 0 || btnRect.height === 0 || trackRect.width === 0) return;

    const isRtl =
      typeof window !== 'undefined' &&
      window.getComputedStyle(trackEl).direction === 'rtl';

    const borderInline = trackEl.clientLeft || 0;
    const borderTop = trackEl.clientTop || 0;

    const x = isRtl
      ? Math.round(btnRect.right - (trackRect.right - borderInline))
      : Math.round(btnRect.left - (trackRect.left + borderInline));
    const y = Math.round(btnRect.top - (trackRect.top + borderTop));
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
  }, []);

  React.useEffect(() => {
    measureActiveTrigger();
    const trackEl = localRef.current;
    if (!trackEl) return;

    let mutationObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(() => {
        measureActiveTrigger();
      });
      mutationObserver.observe(trackEl, {
        attributes: true,
        subtree: true,
        attributeFilter: ['data-state', 'aria-selected', 'dir'],
      });
    }

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        measureActiveTrigger();
      });
      resizeObserver.observe(trackEl);
    }

    window.addEventListener('resize', measureActiveTrigger, { passive: true });
    return () => {
      mutationObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', measureActiveTrigger);
    };
  }, [measureActiveTrigger]);

  return (
    <TabsPrimitive.List
      ref={setRefs}
      data-slider-ready={sliderMetrics.ready ? 'true' : 'false'}
      className={cn(
        'group relative inline-flex h-11 items-center justify-center rounded-xl bg-surface-secondary p-1 text-content-secondary border border-border-subtle/50',
        className
      )}
      {...props}
    >
      <div
        aria-hidden="true"
        data-testid="tabs-list-sliding-indicator"
        className={cn(
          'pointer-events-none absolute start-0 top-0 z-10 rounded-lg bg-primary shadow-sm',
          sliderMetrics.ready ? 'opacity-100' : 'opacity-0'
        )}
        style={{
          width: `${sliderMetrics.width}px`,
          height: `${sliderMetrics.height}px`,
          transform: `translate3d(${sliderMetrics.x}px, ${sliderMetrics.y}px, 0)`,
          transition:
            'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), width 380ms cubic-bezier(0.22, 1, 0.36, 1), height 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
        }}
      />
      {children}
    </TabsPrimitive.List>
  );
});
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'relative z-20 inline-flex items-center justify-center whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-white data-[state=active]:font-black text-content-secondary hover:text-content-primary',
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, style, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      'mt-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 data-[state=active]:animate-in data-[state=active]:fade-in motion-reduce:animate-none',
      className
    )}
    style={
      {
        '--tw-enter-opacity': '0',
        '--tw-enter-translate-x': '18px',
        '--tw-enter-translate-y': '6px',
        '--tw-enter-scale': '0.992',
        '--tw-duration': '360ms',
        ...style,
      } as React.CSSProperties
    }
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
