/**
 * Purpose: Reusable non-modal Select Dropdown primitive (SelectTrigger, SelectPopover, SelectListBox, SelectItem) + FunnelConeIcon.
 * Reused In: frontend/src/components/catalog/CatalogFilterControl.tsx and any icon/label-triggered 1-click filter dropdown across KNZiN.
 * Key Props/Inputs: Select (open, onOpenChange, modal=false), SelectTrigger (active, hideChevron), SelectPopover (align), SelectItem (selected, trailing, onSelect).
 */
'use client';

import * as React from 'react';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const Select = ({
  modal = false,
  ...props
}: DropdownMenuPrimitive.DropdownMenuProps) => (
  <DropdownMenuPrimitive.Root modal={modal} {...props} />
);
Select.displayName = 'Select';

export interface SelectTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  hideChevron?: boolean;
}

const SelectTrigger = React.forwardRef<HTMLButtonElement, SelectTriggerProps>(
  ({ className, children, active = false, hideChevron = false, ...props }, ref) => (
    <DropdownMenuPrimitive.Trigger asChild>
      <button
        ref={ref}
        type="button"
        data-active={active ? 'true' : 'false'}
        className={cn(
          'group inline-flex h-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          'disabled:cursor-not-allowed disabled:opacity-50',
          active
            ? 'bg-primary hover:bg-primary-hover text-white border-transparent'
            : 'bg-surface hover:bg-surface-secondary text-content-primary border-border-subtle',
          className
        )}
        {...props}
      >
        {children}
        {!hideChevron && (
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'size-3.5 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180',
              active ? 'text-white/90' : 'text-content-muted'
            )}
          />
        )}
      </button>
    </DropdownMenuPrimitive.Trigger>
  )
);
SelectTrigger.displayName = 'SelectTrigger';

const SelectPopover = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 6, collisionPadding = 12, ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        'z-50 min-w-[14.5rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-border-subtle bg-surface-elevated p-1.5 text-content-primary shadow-xl',
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
        'data-[side=bottom]:slide-in-from-top-1.5 data-[side=top]:slide-in-from-bottom-1.5',
        className
      )}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
));
SelectPopover.displayName = 'SelectPopover';

const SelectListBox = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height,24rem))] overflow-y-auto outline-none space-y-1',
      className
    )}
    {...props}
  />
));
SelectListBox.displayName = 'SelectListBox';

const SelectSection = DropdownMenuPrimitive.Group;

const SelectHeader = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn(
      'px-2.5 pt-1 pb-0.5 text-[11px] font-extrabold uppercase tracking-wider text-content-muted text-start select-none',
      className
    )}
    {...props}
  />
));
SelectHeader.displayName = 'SelectHeader';

const SelectSeparator = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn('my-1 h-px bg-border-subtle', className)}
    {...props}
  />
));
SelectSeparator.displayName = 'SelectSeparator';

export interface SelectItemProps
  extends React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> {
  selected?: boolean;
  trailing?: React.ReactNode;
}

const SelectItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  SelectItemProps
>(({ className, children, selected = false, trailing, ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    aria-current={selected ? 'true' : undefined}
    data-selected={selected ? 'true' : 'false'}
    className={cn(
      'relative flex min-h-[42px] sm:min-h-[38px] w-full cursor-pointer select-none items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs sm:text-sm outline-none transition-colors text-start',
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      selected
        ? 'bg-primary text-white font-bold focus:bg-primary-hover focus:text-white'
        : 'bg-transparent text-content-primary font-semibold hover:bg-surface-secondary focus:bg-surface-secondary',
      className
    )}
    {...props}
  >
    <span className="inline-flex items-center gap-2 min-w-0 truncate">
      {children}
    </span>
    {trailing !== undefined ? (
      trailing
    ) : selected ? (
      <Check aria-hidden="true" className="size-4 shrink-0" />
    ) : null}
  </DropdownMenuPrimitive.Item>
));
SelectItem.displayName = 'SelectItem';

/**
 * Geometric 2-tone Cone / Funnel SVG icon matching the KNZiN filtration reference icon.
 * Uses currentColor with dual-facet opacity so it adapts cleanly across idle and active states.
 */
export function FunnelConeIcon({
  className,
  ...props
}: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('size-4 shrink-0', className)}
      {...props}
    >
      {/* Top flared rim (left + right 2-tone facets) */}
      <path
        d="M3 4.25C3 3.56 3.56 3 4.25 3H12V6.25H3V4.25Z"
        fill="currentColor"
      />
      <path
        d="M12 3H19.75C20.44 3 21 3.56 21 4.25V6.25H12V3Z"
        fill="currentColor"
        fillOpacity="0.82"
      />
      {/* Angled cone body */}
      <path d="M3 6.25H12V13.25H9.5L3 6.25Z" fill="currentColor" fillOpacity="0.92" />
      <path d="M12 6.25H21L14.5 13.25H12V6.25Z" fill="currentColor" fillOpacity="0.74" />
      {/* Vertical funnel spout with angled bottom tip */}
      <path
        d="M9.5 13.25H12V20.6L10.35 21.65C9.89 21.94 9.5 21.61 9.5 21.07V13.25Z"
        fill="currentColor"
      />
      <path
        d="M12 13.25H14.5V19.05L12 20.6V13.25Z"
        fill="currentColor"
        fillOpacity="0.78"
      />
    </svg>
  );
}

export {
  Select,
  SelectTrigger,
  SelectPopover,
  SelectListBox,
  SelectSection,
  SelectHeader,
  SelectSeparator,
  SelectItem,
};
