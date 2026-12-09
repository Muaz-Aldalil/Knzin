'use client';

/**
 * Purpose: Interactive panel allowing Admin to auto-cut (~1.5s) or scrub-capture a course cover image
 *          directly from an existing course part video or any local video file on their device.
 * Reused In: admin/courses/[id]/page.tsx (Edit Course) and admin/courses/new/page.tsx (Create Course).
 * Key Inputs: isAr, partVideos (existing parts with direct video URLs), onCoverCaptured(url), feedback callbacks.
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Camera, Film, Loader2, Sparkles, Upload, X } from 'lucide-react';
import { uploadAdminImage } from '@/lib/api/media';
import { formatTimestamp, normalizeDirectMediaUrl, parseVideoUrl } from '@/lib/video';

export interface CourseVideoSourceOption {
  id: string;
  partNumber: number;
  label: string;
  videoUrl: string;
}

interface CourseCoverVideoCaptureProps {
  isAr: boolean;
  partVideos?: CourseVideoSourceOption[];
  onCoverCaptured: (uploadedUrl: string) => Promise<void> | void;
  onClose: () => void;
  onNotifyError: (err: unknown, fallback: string) => void;
}

async function captureCanvasJpegFromVideo(videoEl: HTMLVideoElement): Promise<File | null> {
  const w = videoEl.videoWidth;
  const h = videoEl.videoHeight;
  if (!w || !h) return null;

  const maxSide = 1280;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.88)
  );
  if (!blob) return null;

  return new File([blob], `course-cover-${Date.now()}.jpg`, { type: 'image/jpeg' });
}

export function CourseCoverVideoCapture({
  isAr,
  partVideos = [],
  onCoverCaptured,
  onClose,
  onNotifyError,
}: CourseCoverVideoCaptureProps) {
  const directPartVideos = useMemo(
    () =>
      partVideos.filter((p) => {
        const parsed = parseVideoUrl(p.videoUrl);
        return Boolean(p.videoUrl.trim()) && parsed.provider === 'direct';
      }),
    [partVideos]
  );

  const [selectedPartId, setSelectedPartId] = useState<string>(directPartVideos[0]?.id ?? '');
  const [localVideoFile, setLocalVideoFile] = useState<File | null>(null);
  const [localObjectUrl, setLocalObjectUrl] = useState<string>('');
  const [duration, setDuration] = useState(0);
  const [scrubTime, setScrubTime] = useState(0);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const localFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!localVideoFile) {
      setLocalObjectUrl('');
      return;
    }
    const url = URL.createObjectURL(localVideoFile);
    setLocalObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [localVideoFile]);

  const activeSourceUrl = useMemo(() => {
    if (localObjectUrl) return localObjectUrl;
    const picked = directPartVideos.find((p) => p.id === selectedPartId) || directPartVideos[0];
    return picked ? normalizeDirectMediaUrl(picked.videoUrl) : '';
  }, [localObjectUrl, directPartVideos, selectedPartId]);

  useEffect(() => {
    setIsVideoReady(false);
    setLoadFailed(false);
    setDuration(0);
    setScrubTime(0);
  }, [activeSourceUrl]);

  const handleCaptureAtCurrentFrame = async () => {
    const el = videoRef.current;
    if (!el || !isVideoReady) return;
    setIsCapturing(true);
    try {
      const file = await captureCanvasJpegFromVideo(el);
      if (!file) {
        throw new Error(isAr ? 'تعذّر التقاط اللقطة من هذا الفيديو.' : 'Could not capture frame from this video.');
      }
      const res = await uploadAdminImage(file, 'courses');
      if (res?.url) {
        await onCoverCaptured(res.url);
        onClose();
      }
    } catch (err) {
      onNotifyError(
        err,
        isAr ? 'تعذّر استخراج وحفظ صورة الغلاف من الفيديو.' : 'Failed to extract and save cover image from video.'
      );
    } finally {
      setIsCapturing(false);
    }
  };

  const handleAutoCutFrame = async () => {
    const el = videoRef.current;
    if (!el || !isVideoReady) return;
    setIsCapturing(true);
    try {
      const targetSec = duration > 2 ? Math.min(1.5, duration * 0.15) : Math.min(0.4, duration * 0.5);
      await new Promise<void>((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          el.removeEventListener('seeked', finish);
          resolve();
        };
        el.addEventListener('seeked', finish, { once: true });
        setTimeout(finish, 1800);
        try {
          el.currentTime = targetSec;
          setScrubTime(targetSec);
        } catch {
          finish();
        }
      });

      const file = await captureCanvasJpegFromVideo(el);
      if (!file) {
        throw new Error(isAr ? 'تعذّر القص التلقائي من الفيديو.' : 'Could not auto-cut frame from video.');
      }
      const res = await uploadAdminImage(file, 'courses');
      if (res?.url) {
        await onCoverCaptured(res.url);
        onClose();
      }
    } catch (err) {
      onNotifyError(
        err,
        isAr ? 'تعذّر القص التلقائي لصورة الغلاف.' : 'Failed to auto-cut cover image from video.'
      );
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <div
      data-testid="course-cover-video-capture-panel"
      className="mt-3 p-4 rounded-xl bg-surface-secondary/70 border border-border-subtle space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Film className="w-4 h-4 text-primary shrink-0" />
          <span className="text-xs font-bold text-content-primary truncate">
            {isAr ? 'استخراج غلاف الدورة من فيديو' : 'Extract Course Cover Frame From Video'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={isAr ? 'إغلاق' : 'Close'}
          className="p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Video Source Picker: Existing Course Part Video OR Local Video File */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        {directPartVideos.length > 0 && (
          <select
            value={localVideoFile ? '__local__' : selectedPartId}
            onChange={(e) => {
              if (e.target.value === '__local__') {
                localFileInputRef.current?.click();
                return;
              }
              setLocalVideoFile(null);
              setSelectedPartId(e.target.value);
            }}
            data-testid="cover-video-part-select"
            className="flex-1 min-h-10 px-3 py-2 rounded-xl bg-surface-card border border-border-subtle text-xs font-semibold text-content-primary focus:outline-hidden focus:border-primary"
          >
            {directPartVideos.map((p) => (
              <option key={p.id} value={p.id}>
                {isAr ? `الجزء ${p.partNumber}: ${p.label}` : `Part ${p.partNumber}: ${p.label}`}
              </option>
            ))}
            {localVideoFile && (
              <option value="__local__">
                {isAr ? `فيديو محلي: ${localVideoFile.name}` : `Local video: ${localVideoFile.name}`}
              </option>
            )}
          </select>
        )}

        <input
          ref={localFileInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setLocalVideoFile(file);
            }
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => localFileInputRef.current?.click()}
          data-testid="pick-local-video-for-cover-btn"
          className="min-h-10 px-3 py-2 rounded-xl bg-surface-card hover:bg-surface-elevated border border-border-subtle text-xs font-bold text-content-primary inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <Upload className="w-3.5 h-3.5 text-primary" />
          <span>
            {directPartVideos.length > 0
              ? isAr
                ? 'أو فيديو من جهازك'
                : 'Or pick local video'
              : isAr
                ? 'اختر فيديو من جهازك'
                : 'Pick video from device'}
          </span>
        </button>
      </div>

      {!activeSourceUrl ? (
        <p className="text-xs text-content-muted">
          {isAr
            ? 'لا يوجد فيديو محلي مرفوع في أجزاء هذه الدورة بعد. اختر ملف فيديو من جهازك لقص صورة الغلاف منه.'
            : 'No local uploaded part videos found yet. Choose a local video file from your device to cut a cover frame.'}
        </p>
      ) : loadFailed ? (
        <p className="text-xs text-amber-400">
          {isAr
            ? 'تعذّر فك ترميز هذا الفيديو في المتصفح. جرّب اختيار فيديو MP4 آخر أو رفع صورة غلاف مباشرة.'
            : 'This video format could not be decoded in the browser. Try another MP4 file or upload an image directly.'}
        </p>
      ) : (
        <div className="space-y-2.5">
          <div className="relative w-full max-h-60 rounded-xl overflow-hidden bg-black border border-border-subtle flex items-center justify-center">
            <video
              key={activeSourceUrl}
              ref={videoRef}
              src={activeSourceUrl}
              crossOrigin={activeSourceUrl.includes('/api/v1/media/') ? 'use-credentials' : 'anonymous'}
              muted
              playsInline
              preload="metadata"
              onLoadedMetadata={(e) => {
                const el = e.currentTarget;
                const d = Number.isFinite(el.duration) ? el.duration : 0;
                setDuration(d);
                const initSec = d > 2 ? Math.min(1.5, d * 0.15) : 0;
                try {
                  el.currentTime = initSec;
                  setScrubTime(initSec);
                } catch {}
              }}
              onLoadedData={() => setIsVideoReady(true)}
              onError={() => setLoadFailed(true)}
              className="max-h-60 w-full object-contain bg-black"
            />
          </div>

          {duration > 0 && (
            <div dir="ltr" className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={scrubTime}
                data-testid="cover-video-frame-scrubber"
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setScrubTime(val);
                  if (videoRef.current) videoRef.current.currentTime = val;
                }}
                className="flex-1 accent-primary cursor-pointer"
              />
              <bdi dir="ltr" className="text-xs font-mono font-bold tabular-nums text-content-secondary shrink-0">
                {formatTimestamp(scrubTime)} / {formatTimestamp(duration)}
              </bdi>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!isVideoReady || isCapturing}
              onClick={() => void handleAutoCutFrame()}
              data-testid="cover-video-auto-cut-btn"
              className="min-h-10 px-3.5 py-2 rounded-xl bg-surface-card hover:bg-surface-elevated border border-border-subtle text-xs font-bold text-content-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isCapturing ? <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" /> : <Sparkles className="w-3.5 h-3.5 text-primary" />}
              <span>{isAr ? 'قص تلقائي من الفيديو' : 'Auto-Cut Cover Frame'}</span>
            </button>

            <button
              type="button"
              disabled={!isVideoReady || isCapturing}
              onClick={() => void handleCaptureAtCurrentFrame()}
              data-testid="cover-video-capture-current-btn"
              className="min-h-10 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isCapturing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              <span>{isAr ? 'اعتماد هذه اللقطة كغلاف للدورة' : 'Use This Frame as Cover'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
