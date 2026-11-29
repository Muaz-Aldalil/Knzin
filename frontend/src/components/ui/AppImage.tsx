'use client';

/**
 * Purpose: Universal resilient image renderer with automatic URL normalization, SSR pre-hydration broken-image
 *          recovery, loop-safe `onError` swapping, and KNZiN design-system fallback artwork (`knzin-fallback.webp`).
 * Reused In: Course cards, Enrolled/Resume cards, Draw/Prize cards, HowItWorks modal, CMS/Admin previews, and broken avatars.
 * Key Props/Inputs: src (string | null | undefined), alt (string), fallbackSrc (optional override), fill (boolean).
 */

import React, { useEffect, useRef, useState } from 'react';
import { KNZIN_FALLBACK_IMAGE_PATH, resolveSafeImageSrc } from '@/lib/image';

export interface AppImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  alt: string;
  fallbackSrc?: string;
  fill?: boolean;
}

export function AppImage({
  src,
  alt,
  fallbackSrc = KNZIN_FALLBACK_IMAGE_PATH,
  fill = false,
  className = '',
  onError,
  ...rest
}: AppImageProps) {
  const resolvedSrc = resolveSafeImageSrc(src, fallbackSrc);
  const [hasErrored, setHasErrored] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setHasErrored(false);
  }, [resolvedSrc, fallbackSrc]);

  // Recover images that already finished failing before React hydrated on the client
  useEffect(() => {
    const img = imgRef.current;
    if (!img || hasErrored || resolvedSrc === fallbackSrc) return;
    if (img.complete && img.naturalWidth === 0) {
      setHasErrored(true);
    }
  }, [resolvedSrc, hasErrored, fallbackSrc]);

  const effectiveSrc = hasErrored ? fallbackSrc : resolvedSrc;
  const usingFallback = hasErrored || resolvedSrc === fallbackSrc;

  const handleError: React.ReactEventHandler<HTMLImageElement> = (event) => {
    if (!hasErrored && effectiveSrc !== fallbackSrc) {
      setHasErrored(true);
    }
    onError?.(event);
  };

  const fillClasses = fill ? 'absolute inset-0 w-full h-full' : '';

  return (
    <img
      ref={imgRef}
      src={effectiveSrc}
      alt={alt}
      onError={handleError}
      data-fallback-active={usingFallback ? 'true' : undefined}
      className={`${fillClasses} ${className}`.trim()}
      {...rest}
    />
  );
}
