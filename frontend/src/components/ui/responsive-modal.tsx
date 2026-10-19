'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMediaQuery } from '@/hooks/use-media-query';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';

interface BaseProps {
  children: React.ReactNode;
}

interface RootResponsiveModalProps extends BaseProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  forceDialog?: boolean;
}

interface ResponsiveModalProps extends BaseProps {
  className?: string;
  asChild?: true;
  id?: string;
  dir?: 'rtl' | 'ltr';
  hideCloseButton?: boolean;
}

const ResponsiveModalContext = React.createContext<{ isDesktop: boolean }>({
  isDesktop: true,
});

const useResponsiveModalContext = () => React.useContext(ResponsiveModalContext);

/**
 * Credenza-pattern Responsive Modal:
 * - Desktop (>= 768px): Renders a centered Radix Dialog.
 * - Mobile (< 768px): Renders a swipeable Vaul Bottom Sheet Drawer with grabber handle (unless forceDialog is true).
 */
function ResponsiveModal({ children, forceDialog = false, ...props }: RootResponsiveModalProps) {
  const mediaDesktop = useMediaQuery('(min-width: 768px)');
  const isDesktop = forceDialog || mediaDesktop;
  const ModalComponent = isDesktop ? Dialog : Drawer;

  return (
    <ResponsiveModalContext.Provider value={{ isDesktop }}>
      <ModalComponent {...props}>{children}</ModalComponent>
    </ResponsiveModalContext.Provider>
  );
}

function ResponsiveModalTrigger({ children, className, ...props }: ResponsiveModalProps) {
  const { isDesktop } = useResponsiveModalContext();
  const TriggerComponent = isDesktop ? DialogTrigger : DrawerTrigger;

  return (
    <TriggerComponent className={className} {...props}>
      {children}
    </TriggerComponent>
  );
}

function ResponsiveModalClose({ children, className, ...props }: ResponsiveModalProps) {
  const { isDesktop } = useResponsiveModalContext();
  const CloseComponent = isDesktop ? DialogClose : DrawerClose;

  return (
    <CloseComponent className={className} {...props}>
      {children}
    </CloseComponent>
  );
}

function ResponsiveModalContent({
  children,
  className,
  hideCloseButton = false,
  ...props
}: ResponsiveModalProps) {
  const { isDesktop } = useResponsiveModalContext();

  if (isDesktop) {
    return (
      <DialogContent
        className={className}
        hideCloseButton={hideCloseButton}
        {...props}
      >
        {children}
      </DialogContent>
    );
  }

  return (
    <DrawerContent
      className={cn(
        'px-4 pt-1 pb-5 overflow-hidden after:hidden',
        hideCloseButton && '[&>[data-vaul-handle]]:hidden',
        className
      )}
      {...props}
    >
      {!hideCloseButton && (
        <DrawerClose
          data-testid="modal-top-close-x"
          className="absolute end-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer z-10"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DrawerClose>
      )}
      <div className="max-h-[85dvh] overflow-y-auto">{children}</div>
    </DrawerContent>
  );
}

function ResponsiveModalHeader({ children, className, ...props }: ResponsiveModalProps) {
  const { isDesktop } = useResponsiveModalContext();
  const HeaderComponent = isDesktop ? DialogHeader : DrawerHeader;

  return (
    <HeaderComponent className={className} {...props}>
      {children}
    </HeaderComponent>
  );
}

function ResponsiveModalTitle({ children, className, ...props }: ResponsiveModalProps) {
  const { isDesktop } = useResponsiveModalContext();
  const TitleComponent = isDesktop ? DialogTitle : DrawerTitle;

  return (
    <TitleComponent className={className} {...props}>
      {children}
    </TitleComponent>
  );
}

function ResponsiveModalDescription({ children, className, ...props }: ResponsiveModalProps) {
  const { isDesktop } = useResponsiveModalContext();
  const DescriptionComponent = isDesktop ? DialogDescription : DrawerDescription;

  return (
    <DescriptionComponent className={className} {...props}>
      {children}
    </DescriptionComponent>
  );
}

function ResponsiveModalBody({ children, className, ...props }: ResponsiveModalProps) {
  const { isDesktop } = useResponsiveModalContext();
  return (
    <div
      className={cn(isDesktop ? 'px-0' : 'px-1 pb-1', className)}
      {...props}
    >
      {children}
    </div>
  );
}

function ResponsiveModalFooter({ children, className, ...props }: ResponsiveModalProps) {
  const { isDesktop } = useResponsiveModalContext();
  const FooterComponent = isDesktop ? DialogFooter : DrawerFooter;

  return (
    <FooterComponent className={className} {...props}>
      {children}
    </FooterComponent>
  );
}

export {
  ResponsiveModal,
  ResponsiveModalTrigger,
  ResponsiveModalClose,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalBody,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
};
