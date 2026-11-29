'use client';

/**
 * Purpose: Reusable circular Winner Avatar badge with automatic URL resolution, KNZiN fallback image on broken URLs,
 *          and clean initial-letter circle when no avatar is uploaded.
 * Reused In: DrawsArena.tsx (#hall-of-fame), ConcludedDrawsList.tsx, LatestThreeWinnersRow.tsx, WinnerMetadataForm.tsx, and hall-of-fame/page.tsx.
 * Key Props/Inputs: avatarUrl (string | null), displayName (string), size ('xs' | 'sm' | 'md' | 'lg'), testId (optional string).
 */

import React from 'react';
import { resolveAvatarUrl } from '@/lib/api/profile';
import { AppImage } from '@/components/ui/AppImage';

export interface WinnerAvatarProps {
  avatarUrl?: string | null;
  displayName: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  testId?: string;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<WinnerAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-7 h-7 text-xs',
  md: 'w-10 h-10 sm:w-11 sm:h-11 text-sm',
  lg: 'w-12 h-12 text-sm',
};

export function WinnerAvatar({
  avatarUrl,
  displayName,
  size = 'sm',
  testId,
  className = '',
}: WinnerAvatarProps) {
  const hasExplicitAvatar = Boolean(avatarUrl && avatarUrl.trim().length > 0);
  const resolved = hasExplicitAvatar ? resolveAvatarUrl(avatarUrl) : null;
  const initialChar =
    (displayName || 'K').replace(/[^a-zA-Z\u0600-\u06FF]/g, '').charAt(0) || 'K';
  const sizeClass = SIZE_CLASSES[size];

  // Per A3: when an avatar path/URL is configured, render AppImage so broken paths swap to KNZiN fallback;
  // when no avatar was uploaded at all, keep the clean initial-letter circle.
  if (hasExplicitAvatar) {
    return (
      <AppImage
        src={resolved ?? avatarUrl}
        alt={displayName}
        data-testid={testId}
        className={`${sizeClass} rounded-full object-cover object-center border border-border-subtle bg-surface-secondary shrink-0 ${className}`.trim()}
      />
    );
  }

  return (
    <span
      data-testid={testId}
      aria-label={displayName}
      className={`${sizeClass} rounded-full bg-surface-secondary border border-border-subtle inline-flex items-center justify-center font-black text-primary select-none shrink-0 ${className}`.trim()}
    >
      {initialChar}
    </span>
  );
}
