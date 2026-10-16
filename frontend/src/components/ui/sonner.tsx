'use client';

import React from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useTheme } from '@/components/providers/ThemeProvider';

export function Toaster({ ...props }: ToasterProps) {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
      position="top-center"
      closeButton
      richColors
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            'group toast group-[.toaster]:bg-surface group-[.toaster]:text-content-primary group-[.toaster]:border-border-subtle group-[.toaster]:shadow-xl group-[.toaster]:rounded-2xl font-sans',
          description: 'group-[.toast]:text-content-secondary text-xs',
          actionButton:
            'group-[.toast]:bg-primary group-[.toast]:text-white font-bold rounded-xl',
          cancelButton:
            'group-[.toast]:bg-surface-secondary group-[.toast]:text-content-secondary rounded-xl',
        },
      }}
      {...props}
    />
  );
}
