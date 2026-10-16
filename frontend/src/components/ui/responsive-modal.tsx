'use client';

import * as React from 'react';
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
}

interface ResponsiveModalProps extends BaseProps {
  className?: string;
  asChild?: true;
  id?: string;
  dir?: 'rtl' | 'ltr';
}

const ResponsiveModalContext = React.createContext<{ isDesktop: boolean }>({
  isDesktop: true,
});

const useResponsiveModalContext = () => React.useContext(ResponsiveModalContext);

/**
 * Credenza-pattern Responsive Modal:
 * - Desktop (>= 768px): Renders a centered Radix Dialog.
 * - Mobile (< 768px): Renders a swipeable Vaul Bottom Sheet Drawer with grabber handle.
 */
function ResponsiveModal({ children, ...props }: RootResponsiveModalProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');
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

function ResponsiveModalContent({ children, className, ...props }: ResponsiveModalProps) {
  const { isDesktop } = useResponsiveModalContext();

  if (isDesktop) {
    return (
      <DialogContent className={className} {...props}>
        {children}
      </DialogContent>
    );
  }

  return (
    <DrawerContent
      className={cn('px-4 pt-1 pb-6 overflow-y-auto', className)}
      {...props}
    >
      <div className="overflow-y-auto max-h-[80dvh] px-1">{children}</div>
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
      className={cn(isDesktop ? 'px-0' : 'px-5 pb-4', className)}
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
