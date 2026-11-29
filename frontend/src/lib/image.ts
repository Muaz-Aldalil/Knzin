/**
 * Purpose: Central image URL normalization, safety validation, and KNZiN branded fallback resolution.
 * Reused In: AppImage.tsx, WinnerAvatar.tsx, CourseCard.tsx, EnrolledCourseCard.tsx, DrawCard.tsx, and Admin media previews.
 */

export const KNZIN_FALLBACK_IMAGE_PATH = '/images/knzin-fallback.webp';

const INVALID_LITERAL_VALUES = new Set(['null', 'undefined', 'none', 'nan', 'about:blank']);

/**
 * Normalizes an image URL input by extracting the direct image URL
 * if the user pasted a Google Images search redirect URL (e.g. google.com/imgres?imgurl=...).
 */
export function normalizeImageUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  try {
    if (trimmed.includes('google.') && trimmed.includes('/imgres')) {
      const parsed = new URL(trimmed);
      const directUrl = parsed.searchParams.get('imgurl');
      if (directUrl) {
        const decoded = decodeURIComponent(directUrl).trim();
        if (/^https?:\/\//i.test(decoded)) {
          return decoded;
        }
      }
    }
  } catch {
    // If URL parsing fails, return as-is
  }

  return trimmed;
}

/**
 * Resolves a raw image path/URL to a safe renderable src string.
 * - Normalizes localhost/127.0.0.1 `/storage/...` links to relative `/storage/...` paths.
 * - Rejects empty, malformed, or unsafe schemes (`javascript:`, `vbscript:`, non-image `data:` URIs).
 * - Falls back to KNZIN_FALLBACK_IMAGE_PATH unless a custom fallback (including `''`) is supplied.
 */
export function resolveSafeImageSrc(
  url: string | undefined | null,
  fallback: string = KNZIN_FALLBACK_IMAGE_PATH
): string {
  const normalized = normalizeImageUrl(url);
  if (!normalized || INVALID_LITERAL_VALUES.has(normalized.toLowerCase())) {
    return fallback;
  }

  const rewrittenStorage = normalized.replace(
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/storage\//i,
    '/storage/'
  );

  // Allow root-relative paths (`/storage/...`, `/images/...`), excluding protocol-relative `//evil.tld`
  if (rewrittenStorage.startsWith('/') && !rewrittenStorage.startsWith('//')) {
    return rewrittenStorage;
  }

  // Allow blob URLs (local upload previews) and safe raster/svg data URIs
  if (/^blob:/i.test(rewrittenStorage)) {
    return rewrittenStorage;
  }

  if (/^data:image\/(png|jpe?g|webp|gif|avif|bmp|x-icon|vnd\.microsoft\.icon|svg\+xml);/i.test(rewrittenStorage)) {
    return rewrittenStorage;
  }

  // Allow valid http(s) URLs only
  if (/^https?:\/\//i.test(rewrittenStorage)) {
    try {
      const parsed = new URL(rewrittenStorage);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return rewrittenStorage;
      }
    } catch {
      return fallback;
    }
  }

  return fallback;
}
