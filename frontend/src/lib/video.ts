export type VideoProvider = 'youtube' | 'vimeo' | 'direct';

export interface ParsedVideo {
  provider: VideoProvider;
  id: string;
  embedUrl: string;
}

/**
 * Parses video URL into provider, ID, and safe embed URL with timestamp support
 */
export function parseVideoUrl(url: string, startSeconds = 0): ParsedVideo {
  if (!url) {
    return {
      provider: 'youtube',
      id: '',
      embedUrl: '',
    };
  }

  // YouTube match: watch?v=ID, youtu.be/ID, embed/ID, shorts/ID
  const ytRegex = /(?:youtube\.com\/(?:shorts\/|[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const ytMatch = url.match(ytRegex);

  if (ytMatch && ytMatch[1]) {
    const id = ytMatch[1];
    const params = new URLSearchParams({
      autoplay: '1',
      rel: '0',
      modestbranding: '1',
      enablejsapi: '1',
    });
    if (startSeconds > 0) {
      params.set('start', Math.floor(startSeconds).toString());
    }
    return {
      provider: 'youtube',
      id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`,
    };
  }

  // Vimeo match: vimeo.com/ID
  const vimeoRegex = /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)/;
  const vimeoMatch = url.match(vimeoRegex);

  if (vimeoMatch && (vimeoMatch[3] || vimeoMatch[1])) {
    const id = vimeoMatch[3] || vimeoMatch[1];
    let embedUrl = `https://player.vimeo.com/video/${id}?autoplay=1`;
    if (startSeconds > 0) {
      embedUrl += `#t=${Math.floor(startSeconds)}s`;
    }
    return {
      provider: 'vimeo',
      id,
      embedUrl,
    };
  }

  // Direct video URL or fallback
  return {
    provider: 'direct',
    id: url,
    embedUrl: url,
  };
}

/**
 * Formats seconds into MM:SS or HH:MM:SS
 */
export function formatTimestamp(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Resolves relative `/storage/...` and `/api/v1/media/...` URLs to the active origin safely across localhost & VPS.
 */
export function normalizeDirectMediaUrl(rawUrl?: string | null): string {
  const raw = (rawUrl || '').trim();
  if (!raw) return '';
  if (raw.startsWith('blob:') || raw.startsWith('data:')) return raw;
  if (typeof window !== 'undefined') {
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/(storage|api\/v1\/media)\//i.test(raw)) {
      try {
        const parsed = new URL(raw);
        return `${window.location.origin}${parsed.pathname}${parsed.search}`;
      } catch {}
    }
    if (raw.startsWith('/storage/') || raw.startsWith('/api/v1/media/')) {
      return `${window.location.origin}${raw}`;
    }
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      return raw;
    }
    const configuredApi = process.env.NEXT_PUBLIC_API_URL || '';
    const isRemote =
      window.location?.hostname &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1';
    const useSameOrigin =
      !configuredApi ||
      configuredApi.startsWith('/') ||
      (isRemote && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(configuredApi));
    const apiHost = useSameOrigin
      ? window.location.origin
      : configuredApi.replace(/\/api\/v1\/?$/, '');
    return raw.startsWith('/') ? `${apiHost}${raw}` : `${apiHost}/${raw}`;
  }
  return raw;
}
