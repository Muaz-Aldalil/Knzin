'use client';

/**
 * Purpose: Reusable circular Winner Avatar badge with automatic URL resolution, broken-image recovery, and initial-letter fallback.
 * Reused In: DrawsArena.tsx (#hall-of-fame), ConcludedDrawsList.tsx, LatestThreeWinnersRow.tsx, WinnerMetadataForm.tsx, and hall-of-fame/page.tsx.
 * Key Props/Inputs: avatarUrl (string | null), displayName (string), size ('xs' | 'sm' | 'md' | 'lg'), testId (optional string).
 */

import React, { useState, useEffect } from 'react';
import { resolveAvatarUrl } from '@/lib/api/profile';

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
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const resolved = !imgError ? resolveAvatarUrl(avatarUrl) : null;
  const initialChar =
    (displayName || 'K').replace(/[^a-zA-Z\u0600-\u06FF]/g, '').charAt(0) || 'K';
  const sizeClass = SIZE_CLASSES[size];

  if (resolved) {
    return (
      <img
        src={resolved}
        alt={displayName}
        data-testid={testId}
        onError={() => setImgError(true)}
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
