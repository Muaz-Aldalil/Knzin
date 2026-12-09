'use client';

/**
 * Purpose: Admin video orientation selector (Horizontal 16:9 vs Vertical Reel 9:16) and interactive video cover frame extractor/picker.
 * Reused In: frontend/src/app/[locale]/admin/courses/[id]/page.tsx (Edit Part modal -> Video section).
 * Key Inputs: videoUrl, localPreviewFile, orientation, posterUrl, callbacks for orientation & poster updates.
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Smartphone,
  Monitor,
  Camera,
  Upload,
  X,
  Loader2,
  ImageIcon,
  Sparkles,
} from 'lucide-react';
import { uploadAdminImage, validateLocalImageFile } from '@/lib/api/media';
import { AppImage } from '@/components/ui/AppImage';
import { normalizeDirectMediaUrl } from '@/components/lesson/DirectVideoPlayer';
import { parseVideoUrl, formatTimestamp } from '@/lib/video';
import type { VideoOrientation } from '@/types/course-sections';

export interface VideoAnalysisResult {
  width: number;
  height: number;
  duration: number;
  orientation: VideoOrientation;
  posterFile: File | null;
}

/**
 * Extracts video dimensions, auto-detected orientation, and a crisp JPEG poster frame (~1.5s) directly in browser.
 * Returns gracefully with posterFile: null if codec is unsupported so video upload is never blocked.
 */
export async function analyzeLocalVideoAndCaptureFrame(
  sourceFile: File,
  targetSeconds?: number
): Promise<VideoAnalysisResult> {
  const objectUrl = URL.createObjectURL(sourceFile);
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Metadata timeout')), 8000);
      video.onloadedmetadata = () => {
        clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timeout);
        reject(new Error('Video decode unsupported'));
      };
    });

    const width = video.videoWidth || 0;
    const height = video.videoHeight || 0;
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const orientation: VideoOrientation = height > width && width > 0 ? 'portrait' : 'landscape';

    const seekSec =
      targetSeconds !== undefined
        ? Math.max(0, Math.min(duration > 0.2 ? duration - 0.1 : 0, targetSeconds))
        : duration > 0
          ? Math.min(1.5, Math.max(0.1, duration * 0.15))
          : 0.1;

    await new Promise<void>((resolve) => {
      const timeout = setTimeout(() => resolve(), 5000);
      video.onseeked = () => {
        clearTimeout(timeout);
        resolve();
      };
      try {
        video.currentTime = seekSec;
      } catch {
        clearTimeout(timeout);
        resolve();
      }
    });

    const posterFile = await captureVideoElementToFile(video, 'video-poster.jpg');
    return { width, height, duration, orientation, posterFile };
  } catch {
    return { width: 0, height: 0, duration: 0, orientation: 'landscape', posterFile: null };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function captureVideoElementToFile(
  video: HTMLVideoElement,
  filename: string
): Promise<File | null> {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(vw, vh));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vw * scale));
  canvas.height = Math.max(1, Math.round(vh * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.85)
  );
  if (!blob || blob.size === 0) return null;
  return new File([blob], filename, { type: 'image/jpeg' });
}

interface VideoPosterPickerProps {
  isAr: boolean;
  videoUrl: string;
  previewVideoUrl?: string | null;
  localVideoFile: File | null;
  orientation: VideoOrientation;
  autoDetectedOrientation: VideoOrientation | null;
  posterUrl: string;
  onChangeOrientation: (orientation: VideoOrientation) => void;
  onChangePosterUrl: (url: string) => void;
  onNotifySuccess: (msg: string) => void;
  onNotifyWarning: (msg: string) => void;
  onNotifyError: (err: unknown, fallback: string) => void;
}

export function VideoPosterPicker({
  isAr,
  videoUrl,
  previewVideoUrl,
  localVideoFile,
  orientation,
  autoDetectedOrientation,
  posterUrl,
  onChangeOrientation,
  onChangePosterUrl,
  onNotifySuccess,
  onNotifyWarning,
  onNotifyError,
}: VideoPosterPickerProps) {
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const customPosterInputRef = useRef<HTMLInputElement | null>(null);

  const [showFrameScrubber, setShowFrameScrubber] = useState(false);
  const [scrubberDuration, setScrubberDuration] = useState(0);
  const [scrubberTime, setScrubberTime] = useState(0);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isUploadingCustom, setIsUploadingCustom] = useState(false);
  const [localBlobUrl, setLocalBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!localVideoFile) {
      setLocalBlobUrl(null);
      return;
    }
    const url = URL.createObjectURL(localVideoFile);
    setLocalBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [localVideoFile]);

  const effectivePreviewUrl = previewVideoUrl?.trim() || videoUrl;
  const parsedVideo = parseVideoUrl(normalizeDirectMediaUrl(effectivePreviewUrl));
  const isDirectVideo = Boolean(localBlobUrl) || (Boolean(effectivePreviewUrl.trim()) && parsedVideo.provider === 'direct');
  const scrubberSrc = localBlobUrl || (isDirectVideo ? normalizeDirectMediaUrl(effectivePreviewUrl) : '');
  const resolvedPosterPreview = normalizeDirectMediaUrl(posterUrl);

  const handleCaptureCurrentFrame = async () => {
    const el = previewVideoRef.current;
    if (!el) return;
    setIsCapturing(true);
    try {
      const file = await captureVideoElementToFile(el, `poster-${Date.now()}.jpg`);
      if (!file) {
        onNotifyWarning(
          isAr
            ? 'تعذّر التقاط الإطار من هذا الفيديو في المتصفح. يمكنك رفع صورة غلاف مخصصة.'
            : 'Unable to capture frame from this video in browser. You can upload a custom cover image.'
        );
        return;
      }
      const res = await uploadAdminImage(file, 'courses');
      if (res?.url) {
        onChangePosterUrl(res.url);
        onNotifySuccess(isAr ? 'تم التقاط وتعيين صورة الإطار بنجاح.' : 'Video cover frame captured and saved.');
      }
    } catch (err) {
      onNotifyError(err, isAr ? 'تعذّر حفظ صورة الإطار.' : 'Failed to save captured frame.');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleCustomPosterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateLocalImageFile(file, isAr);
    if (!validation.valid) {
      onNotifyWarning(validation.error || (isAr ? 'ملف صورة غير صالح.' : 'Invalid image file.'));
      if (customPosterInputRef.current) customPosterInputRef.current.value = '';
      return;
    }

    setIsUploadingCustom(true);
    try {
      const res = await uploadAdminImage(file, 'courses');
      if (res?.url) {
        onChangePosterUrl(res.url);
        onNotifySuccess(isAr ? 'تم رفع صورة غلاف الفيديو بنجاح.' : 'Custom video cover image uploaded.');
      }
    } catch (err) {
      onNotifyError(err, isAr ? 'تعذّر رفع صورة الغلاف.' : 'Failed to upload custom cover image.');
    } finally {
      setIsUploadingCustom(false);
      if (customPosterInputRef.current) customPosterInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3 pt-2 border-t border-border-subtle">
      {/* 1. Video Player Format Selector (Horizontal 16:9 vs Vertical Reel 9:16) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <label className="text-[11px] font-bold text-content-secondary">
            {isAr ? 'نوع مشغل الفيديو (أفقي / عمودي ريلز)' : 'Video Player Format (Horizontal vs Reel)'}
          </label>
          {autoDetectedOrientation && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-transparent border-0 p-0">
              <Sparkles className="w-3 h-3" />
              <span>
                {autoDetectedOrientation === 'portrait'
                  ? isAr
                    ? 'تم اكتشاف فيديو عمودي (9:16) تلقائياً'
                    : 'Auto-detected: Vertical Reel (9:16)'
                  : isAr
                    ? 'تم اكتشاف فيديو أفقي (16:9) تلقائياً'
                    : 'Auto-detected: Horizontal (16:9)'}
              </span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Video orientation">
          <button
            type="button"
            data-testid="orientation-btn-landscape"
            onClick={() => onChangeOrientation('landscape')}
            className={`min-h-11 px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              orientation === 'landscape'
                ? 'bg-primary text-white border-primary'
                : 'bg-surface-card text-content-secondary border-border-subtle hover:border-border'
            }`}
          >
            <Monitor className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'أفقي عادي (16:9)' : 'Horizontal (16:9)'}</span>
          </button>

          <button
            type="button"
            data-testid="orientation-btn-portrait"
            onClick={() => onChangeOrientation('portrait')}
            className={`min-h-11 px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              orientation === 'portrait'
                ? 'bg-primary text-white border-primary'
                : 'bg-surface-card text-content-secondary border-border-subtle hover:border-border'
            }`}
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'عمودي ريلز (9:16)' : 'Vertical Reel (9:16)'}</span>
          </button>
        </div>
      </div>

      {/* 2. Video Cover Frame (Poster) Preview & Frame Picker */}
      <div className="space-y-2.5 p-3 rounded-xl bg-surface-card border border-border-subtle">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-content-primary">
            <ImageIcon className="w-4 h-4 text-primary shrink-0" />
            <span>{isAr ? 'صورة الإطار الافتراضي للمشغل (Cover Frame)' : 'Video Cover Frame (Poster)'}</span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {isDirectVideo && (
              <button
                type="button"
                data-testid="toggle-frame-scrubber-btn"
                onClick={() => setShowFrameScrubber((prev) => !prev)}
                className="px-2.5 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-secondary border border-border-subtle text-[11px] font-bold text-content-primary inline-flex items-center gap-1 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-primary" />
                <span>
                  {showFrameScrubber
                    ? isAr
                      ? 'إخفاء أداة اختيار الإطار'
                      : 'Hide Frame Picker'
                    : isAr
                      ? 'اختيار لقطة من الفيديو'
                      : 'Pick Frame from Video'}
                </span>
              </button>
            )}

            <input
              ref={customPosterInputRef}
              type="file"
              accept="image/*"
              onChange={handleCustomPosterUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => customPosterInputRef.current?.click()}
              disabled={isUploadingCustom}
              className="px-2.5 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-secondary border border-border-subtle text-[11px] font-bold text-content-primary inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              {isUploadingCustom ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-primary" />}
              <span>{isAr ? 'رفع صورة مخصصة' : 'Upload Image'}</span>
            </button>

            {posterUrl && (
              <button
                type="button"
                onClick={() => onChangePosterUrl('')}
                className="p-1.5 rounded-lg bg-surface-elevated hover:bg-rose-600 hover:text-white border border-border-subtle text-content-muted transition-colors cursor-pointer"
                title={isAr ? 'إزالة صورة الإطار' : 'Clear cover frame'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Saved Poster Thumbnail Preview */}
        {resolvedPosterPreview ? (
          <div className="flex items-center gap-3 p-2 rounded-lg bg-surface-secondary border border-border-subtle">
            <div
              className={`rounded-lg overflow-hidden bg-black border border-border-subtle shrink-0 ${
                orientation === 'portrait' ? 'w-12 h-20' : 'w-24 h-14'
              }`}
            >
              <AppImage
                src={resolvedPosterPreview}
                alt="Video poster preview"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <span className="text-xs font-bold text-emerald-400 block">
                {isAr ? 'الإطار الافتراضي جاهز للعرض في المشغل' : 'Cover frame active on video player'}
              </span>
              <span className="text-[10px] font-mono text-content-muted block truncate" dir="ltr">
                {posterUrl}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-[11px] text-content-muted">
            {isAr
              ? 'عند رفع فيديو محلي يتم التقاط إطار تلقائياً، ويمكنك أيضاً سحب المؤشر لاختيار أي لحظة محددة.'
              : 'Uploading a local video automatically captures a frame, or scrub below to capture any exact moment.'}
          </p>
        )}

        {/* Interactive Scrubber to Pick Any Exact Frame */}
        {showFrameScrubber && scrubberSrc && (
          <div className="space-y-2.5 pt-2 border-t border-border-subtle">
            <div className="flex justify-center bg-black rounded-xl overflow-hidden p-2">
              <video
                ref={previewVideoRef}
                src={scrubberSrc}
                crossOrigin={scrubberSrc.includes('/api/v1/media/') ? 'use-credentials' : 'anonymous'}
                muted
                playsInline
                preload="metadata"
                onLoadedMetadata={(e) => {
                  const el = e.currentTarget;
                  if (Number.isFinite(el.duration) && el.duration > 0) {
                    setScrubberDuration(el.duration);
                    const initial = Math.min(1.5, el.duration * 0.15);
                    el.currentTime = initial;
                    setScrubberTime(initial);
                  }
                }}
                className={
                  orientation === 'portrait'
                    ? 'max-h-[260px] aspect-[9/16] object-contain rounded-lg bg-black'
                    : 'max-h-[220px] w-full object-contain rounded-lg bg-black'
                }
              />
            </div>

            <div className="flex items-center gap-3" dir="ltr">
              <input
                type="range"
                min={0}
                max={Math.max(scrubberDuration, 0.5)}
                step={0.1}
                value={scrubberTime}
                data-testid="poster-frame-scrubber"
                onChange={(e) => {
                  const sec = Number(e.target.value);
                  setScrubberTime(sec);
                  if (previewVideoRef.current) {
                    previewVideoRef.current.currentTime = sec;
                  }
                }}
                className="flex-1 accent-primary cursor-pointer"
              />
              <bdi dir="ltr" className="font-mono text-[11px] text-content-secondary tabular-nums shrink-0">
                {formatTimestamp(scrubberTime)} / {formatTimestamp(scrubberDuration)}
              </bdi>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                data-testid="capture-frame-btn"
                disabled={isCapturing}
                onClick={() => void handleCaptureCurrentFrame()}
                className="min-h-10 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isCapturing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                <span>{isAr ? 'التقاط هذا الإطار كغلاف' : 'Capture This Frame'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
