'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from 'next-intl';
import {
  FileText,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Loader2,
  RefreshCw,
  Maximize2,
  Minimize2,
} from 'lucide-react';

interface InAppPdfReaderProps {
  src: string;
  title?: string;
  heightClassName?: string;
  viewerKey?: number;
  onError?: () => void;
}

interface PdfPageProxy {
  getViewport: (params: { scale: number }) => { width: number; height: number };
  render: (params: {
    canvasContext: CanvasRenderingContext2D;
    viewport: { width: number; height: number };
  }) => { promise: Promise<void>; cancel?: () => void };
}

interface PdfDocumentProxy {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfPageProxy>;
  destroy?: () => Promise<void> | void;
}

interface PdfJsLib {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: {
    data?: Uint8Array | ArrayBuffer;
    url?: string;
    disableWorker?: boolean;
  }) => {
    promise: Promise<PdfDocumentProxy>;
    destroy?: () => void;
  };
}

const PDFJS_LOCAL_SCRIPT_URL = '/vendor/pdfjs/pdf.min.js';
const PDFJS_LOCAL_WORKER_URL = '/vendor/pdfjs/pdf.worker.min.js';

let pdfJsLoadPromise: Promise<PdfJsLib> | null = null;

function loadSelfHostedPdfJs(): Promise<PdfJsLib> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is undefined'));
  }

  const win = window as unknown as { pdfjsLib?: PdfJsLib };
  if (win.pdfjsLib) {
    win.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_LOCAL_WORKER_URL;
    return Promise.resolve(win.pdfjsLib);
  }

  if (pdfJsLoadPromise) {
    return pdfJsLoadPromise;
  }

  pdfJsLoadPromise = new Promise<PdfJsLib>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-knzin-pdfjs="true"]'
    );
    if (existing && win.pdfjsLib) {
      win.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_LOCAL_WORKER_URL;
      resolve(win.pdfjsLib);
      return;
    }

    const script = document.createElement('script');
    script.src = PDFJS_LOCAL_SCRIPT_URL;
    script.async = true;
    script.dataset.knzinPdfjs = 'true';
    script.onload = () => {
      if (win.pdfjsLib) {
        win.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_LOCAL_WORKER_URL;
        resolve(win.pdfjsLib);
      } else {
        pdfJsLoadPromise = null;
        reject(new Error('PDF.js loaded without exposing window.pdfjsLib'));
      }
    };
    script.onerror = () => {
      pdfJsLoadPromise = null;
      reject(new Error('Failed to load self-hosted PDF.js script'));
    };
    document.head.appendChild(script);
  });

  return pdfJsLoadPromise;
}

function normalizeRuntimePdfUrl(rawSrc: string): string {
  const withoutHash = (rawSrc || '').split('#')[0].trim();
  if (!withoutHash) return '';
  if (withoutHash.startsWith('blob:')) return withoutHash;

  if (typeof window !== 'undefined') {
    if (
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/(storage|api\/v1\/media)\//i.test(withoutHash)
    ) {
      try {
        const parsed = new URL(withoutHash);
        return `${window.location.origin}${parsed.pathname}${parsed.search}`;
      } catch {}
    }

    if (withoutHash.startsWith('/storage/') || withoutHash.startsWith('/api/v1/media/')) {
      return `${window.location.origin}${withoutHash}`;
    }

    const isRemoteBrowser =
      window.location?.hostname &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1';

    if (
      isRemoteBrowser &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(withoutHash)
    ) {
      try {
        const parsed = new URL(withoutHash);
        return `${window.location.origin}${parsed.pathname}${parsed.search}`;
      } catch {}
    }

    if (withoutHash.startsWith('http://') || withoutHash.startsWith('https://')) {
      return withoutHash;
    }

    const configuredApi = process.env.NEXT_PUBLIC_API_URL || '';
    const useSameOrigin =
      !configuredApi ||
      configuredApi.startsWith('/') ||
      (isRemoteBrowser && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(configuredApi));

    const apiHost = useSameOrigin
      ? window.location.origin
      : configuredApi.replace(/\/api\/v1\/?$/, '');
    return withoutHash.startsWith('/') ? `${apiHost}${withoutHash}` : `${apiHost}/${withoutHash}`;
  }

  return withoutHash;
}

interface SinglePdfPageCanvasProps {
  pdfDoc: PdfDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoomScale: number;
  onPageVisible?: (pageNumber: number) => void;
}

function SinglePdfPageCanvas({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoomScale,
  onPageVisible,
}: SinglePdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [isRendered, setIsRendered] = useState(false);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || !onPageVisible || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            onPageVisible(pageNumber);
          }
        }
      },
      { threshold: [0.35, 0.65] }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNumber, onPageVisible]);

  useEffect(() => {
    let isCancelled = false;
    let renderTask: { promise: Promise<void>; cancel?: () => void } | null = null;

    const targetWidth = Math.max(260, containerWidth - 24);

    pdfDoc
      .getPage(pageNumber)
      .then((page) => {
        if (isCancelled || !canvasRef.current) return;
        const unscaledViewport = page.getViewport({ scale: 1 });
        const fitScale = targetWidth / Math.max(1, unscaledViewport.width);
        const logicalScale = fitScale * zoomScale;
        const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

        const displayViewport = page.getViewport({ scale: logicalScale });
        const renderViewport = page.getViewport({ scale: logicalScale * dpr });

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.style.width = `${Math.floor(displayViewport.width)}px`;
        canvas.style.height = `${Math.floor(displayViewport.height)}px`;

        renderTask = page.render({
          canvasContext: ctx,
          viewport: renderViewport,
        });

        return renderTask.promise;
      })
      .then(() => {
        if (!isCancelled) {
          setIsRendered(true);
        }
      })
      .catch(() => {
        // Ignore cancelled render tasks during rapid zoom/resize
      });

    return () => {
      isCancelled = true;
      if (renderTask?.cancel) {
        try {
          renderTask.cancel();
        } catch {}
      }
    };
  }, [pdfDoc, pageNumber, containerWidth, zoomScale]);

  return (
    <div
      ref={wrapperRef}
      data-testid={`pdf-canvas-page-${pageNumber}`}
      className="relative flex flex-col items-center justify-center my-2 first:mt-0 last:mb-0"
    >
      {!isRendered && (
        <div className="w-full min-h-[260px] flex items-center justify-center bg-surface rounded-lg border border-border-subtle">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
        </div>
      )}
      <canvas
        ref={canvasRef}
        className="block rounded-lg shadow-md bg-white max-w-none"
      />
    </div>
  );
}

export function InAppPdfReader({
  src,
  title = 'Document Reader',
  heightClassName = 'h-[65dvh] sm:h-[680px]',
  viewerKey = 0,
  onError,
}: InAppPdfReaderProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const fullPreviewScrollRef = useRef<HTMLDivElement | null>(null);
  const [isTouchOrSmallViewport, setIsTouchOrSmallViewport] = useState<boolean>(false);
  const [containerWidth, setContainerWidth] = useState<number>(360);
  const [fullPreviewWidth, setFullPreviewWidth] = useState<number>(360);
  const [isFullPreviewOpen, setIsFullPreviewOpen] = useState<boolean>(false);
  const [pdfDoc, setPdfDoc] = useState<PdfDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [isLoadingCanvas, setIsLoadingCanvas] = useState<boolean>(false);
  const [canvasLoadError, setCanvasLoadError] = useState<boolean>(false);
  const [internalReloadKey, setInternalReloadKey] = useState<number>(0);

  const cleanFetchUrl = normalizeRuntimePdfUrl(src);

  // Detect mobile / tablet / touch devices so they use the isolated touch-scrollable canvas reader
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkViewportMode = () => {
      const coarsePointer =
        typeof window.matchMedia === 'function' &&
        (window.matchMedia('(pointer: coarse)').matches ||
          window.matchMedia('(hover: none)').matches);
      const smallOrTabletScreen = window.innerWidth < 1024;
      setIsTouchOrSmallViewport(Boolean(coarsePointer || smallOrTabletScreen));
      if (scrollContainerRef.current) {
        setContainerWidth(scrollContainerRef.current.clientWidth || window.innerWidth - 32);
      }
      if (fullPreviewScrollRef.current) {
        setFullPreviewWidth(fullPreviewScrollRef.current.clientWidth || window.innerWidth);
      }
    };

    checkViewportMode();
    window.addEventListener('resize', checkViewportMode);
    return () => window.removeEventListener('resize', checkViewportMode);
  }, []);

  // Measure container width on resize
  useEffect(() => {
    if (!scrollContainerRef.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(Math.floor(entry.contentRect.width));
        }
      }
    });
    observer.observe(scrollContainerRef.current);
    return () => observer.disconnect();
  }, [isTouchOrSmallViewport]);

  // Manage full-screen preview overlay lifecycle (width observer, Escape key, body scroll lock)
  useEffect(() => {
    if (!isFullPreviewOpen || typeof window === 'undefined') return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const updateFullPreviewWidth = () => {
      const measured = fullPreviewScrollRef.current?.clientWidth || window.innerWidth;
      if (measured > 0) {
        setFullPreviewWidth(Math.floor(measured));
      }
    };

    updateFullPreviewWidth();

    let observer: ResizeObserver | null = null;
    if (fullPreviewScrollRef.current && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.contentRect.width > 0) {
            setFullPreviewWidth(Math.floor(entry.contentRect.width));
          }
        }
      });
      observer.observe(fullPreviewScrollRef.current);
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFullPreviewOpen(false);
      }
    };

    window.addEventListener('resize', updateFullPreviewWidth);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('resize', updateFullPreviewWidth);
      window.removeEventListener('keydown', handleKeyDown);
      if (observer) {
        observer.disconnect();
      }
    };
  }, [isFullPreviewOpen]);

  // Load PDF into self-hosted PDF.js when on mobile/tablet touch viewport
  useEffect(() => {
    if (!isTouchOrSmallViewport || !cleanFetchUrl) {
      setPdfDoc(null);
      return;
    }

    let isCancelled = false;
    let loadedDoc: PdfDocumentProxy | null = null;
    setIsLoadingCanvas(true);
    setCanvasLoadError(false);

    const buildCandidateUrls = (primaryUrl: string): string[] => {
      const candidates = [primaryUrl];
      if (typeof window !== 'undefined' && !primaryUrl.startsWith('blob:')) {
        try {
          const parsed = new URL(primaryUrl, window.location.origin);
          if (
            parsed.pathname.startsWith('/storage/') ||
            parsed.pathname.startsWith('/api/v1/media/')
          ) {
            const configuredApi = (process.env.NEXT_PUBLIC_API_URL || '').trim();
            if (configuredApi.startsWith('http://') || configuredApi.startsWith('https://')) {
              const apiOrigin = configuredApi.replace(/\/api\/v1\/?$/, '');
              const directBackendUrl = `${apiOrigin}${parsed.pathname}${parsed.search}`;
              if (!candidates.includes(directBackendUrl)) {
                candidates.push(directBackendUrl);
              }
            }
          }
        } catch {}
      }
      return candidates;
    };

    const isPdfHeader = (bytes: Uint8Array): boolean =>
      bytes.length >= 5 &&
      bytes[0] === 0x25 && // %
      bytes[1] === 0x50 && // P
      bytes[2] === 0x44 && // D
      bytes[3] === 0x46 && // F
      bytes[4] === 0x2d; // -

    const fetchPdfBytes = async (): Promise<Uint8Array> => {
      if (cleanFetchUrl.startsWith('blob:')) {
        const blobRes = await fetch(cleanFetchUrl);
        if (!blobRes.ok) throw new Error(`Blob HTTP ${blobRes.status}`);
        const bytes = new Uint8Array(await blobRes.arrayBuffer());
        if (!isPdfHeader(bytes)) throw new Error('Invalid PDF blob header');
        return bytes;
      }

      const token =
        typeof window !== 'undefined' ? localStorage.getItem('knzin_auth_token') : null;
      const candidates = buildCandidateUrls(cleanFetchUrl);

      for (const candidateUrl of candidates) {
        const isPublicStorageFile = candidateUrl.includes('/storage/');

        // 1. Try simple GET first for /storage/ paths to avoid CORS preflight
        if (isPublicStorageFile) {
          try {
            const simpleRes = await fetch(candidateUrl, { method: 'GET' });
            if (simpleRes.ok) {
              const bytes = new Uint8Array(await simpleRes.arrayBuffer());
              if (isPdfHeader(bytes)) {
                return bytes;
              }
            }
          } catch {}
        }

        // 2. Try authenticated GET
        try {
          const headers: Record<string, string> = {};
          if (token) {
            headers['Authorization'] = `Bearer ${token}`;
          }
          const res = await fetch(candidateUrl, {
            method: 'GET',
            headers,
            credentials: 'include',
          });
          if (res.ok) {
            const bytes = new Uint8Array(await res.arrayBuffer());
            if (isPdfHeader(bytes)) {
              return bytes;
            }
          }
        } catch {}
      }

      throw new Error('Unable to fetch valid PDF bytes from any candidate URL');
    };

    Promise.all([loadSelfHostedPdfJs(), fetchPdfBytes()])
      .then(async ([pdfjsLib, pdfBytes]) => {
        if (isCancelled) return null;
        // Use disableWorker: true on mobile/touch viewports for 100% deterministic main-thread rendering
        // without Web Worker CSP, MIME, or cross-origin worker restrictions.
        try {
          return await pdfjsLib.getDocument({
            data: pdfBytes,
            disableWorker: true,
          }).promise;
        } catch {
          return await pdfjsLib.getDocument({ data: pdfBytes }).promise;
        }
      })
      .then((doc) => {
        if (isCancelled || !doc) return;
        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setCurrentPage(1);
        setIsLoadingCanvas(false);
      })
      .catch(() => {
        if (!isCancelled) {
          setIsLoadingCanvas(false);
          setCanvasLoadError(true);
        }
      });

    return () => {
      isCancelled = true;
      if (loadedDoc?.destroy) {
        try {
          void loadedDoc.destroy();
        } catch {}
      }
    };
  }, [isTouchOrSmallViewport, cleanFetchUrl, viewerKey, internalReloadKey]);

  const handlePageVisible = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const handleZoomOut = () => {
    setZoomScale((prev) => Math.max(0.75, Number((prev - 0.25).toFixed(2))));
  };

  const handleZoomIn = () => {
    setZoomScale((prev) => Math.min(2.5, Number((prev + 0.25).toFixed(2))));
  };

  const handleZoomReset = () => {
    setZoomScale(1);
  };

  const iframeSrc = cleanFetchUrl
    ? `${cleanFetchUrl}#toolbar=0&navpanes=0&scrollbar=1`
    : src;

  const fullPreviewModal =
    isFullPreviewOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            data-testid="pdf-full-preview-modal"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onContextMenu={(e) => e.preventDefault()}
            className="fixed inset-0 z-[100] w-screen h-dvh bg-slate-950 flex flex-col select-none"
          >
            {/* Full-Screen Preview Top Control Bar */}
            <div className="px-3 sm:px-5 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-white shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-brand-gold shrink-0" />
                <span className="font-bold truncate max-w-[160px] sm:max-w-[320px]">{title}</span>
                {isTouchOrSmallViewport && numPages > 0 && (
                  <span className="text-slate-300 font-mono tabular-nums text-[11px] bg-slate-800 px-2 py-0.5 rounded-md shrink-0">
                    {isAr
                      ? `صفحة ${currentPage} من ${numPages}`
                      : `Page ${currentPage} of ${numPages}`}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 ms-auto">
                {isTouchOrSmallViewport && (
                  <>
                    <button
                      type="button"
                      onClick={handleZoomOut}
                      disabled={zoomScale <= 0.75}
                      aria-label={isAr ? 'تصغير' : 'Zoom out'}
                      className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-white disabled:opacity-40 cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleZoomReset}
                      className="px-2 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 font-mono font-bold text-[11px] text-white tabular-nums cursor-pointer"
                    >
                      {Math.round(zoomScale * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={handleZoomIn}
                      disabled={zoomScale >= 2.5}
                      aria-label={isAr ? 'تكبير' : 'Zoom in'}
                      className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-white disabled:opacity-40 cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setZoomScale(1);
                        setInternalReloadKey((prev) => prev + 1);
                      }}
                      aria-label={isAr ? 'إعادة ضبط العارض' : 'Reset viewer'}
                      className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setIsFullPreviewOpen(false)}
                  data-testid="pdf-full-preview-close-btn"
                  aria-label={isAr ? 'إغلاق المعاينة الكاملة' : 'Close Full Preview'}
                  className="inline-flex items-center gap-1.5 px-3 h-7 rounded-lg bg-primary hover:bg-primary-hover text-white font-bold text-[11px] transition-colors cursor-pointer shrink-0 ms-1"
                >
                  <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'إغلاق' : 'Close'}</span>
                </button>
              </div>
            </div>

            {/* Full-Screen Preview Scrollable Document Viewport */}
            <div
              ref={fullPreviewScrollRef}
              data-testid="in-app-pdf-full-preview-scroll-container"
              onTouchStart={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
              className="flex-1 w-full h-full overflow-y-auto overflow-x-auto overscroll-contain touch-pan-x touch-pan-y [-webkit-overflow-scrolling:touch] p-2 sm:p-4 bg-slate-900"
            >
              {isTouchOrSmallViewport ? (
                isLoadingCanvas ? (
                  <div className="w-full h-full min-h-[320px] flex flex-col items-center justify-center gap-2 text-slate-300">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    <span className="text-xs font-semibold">
                      {isAr
                        ? 'جاري تحميل صفحات الدليل التطبيقي...'
                        : 'Loading study guide pages...'}
                    </span>
                  </div>
                ) : pdfDoc && numPages > 0 && !canvasLoadError ? (
                  <div className="flex flex-col items-center">
                    {Array.from({ length: numPages }, (_, idx) => idx + 1).map((pageNum) => (
                      <SinglePdfPageCanvas
                        key={`full-preview-${viewerKey}-${internalReloadKey}-page-${pageNum}`}
                        pdfDoc={pdfDoc}
                        pageNumber={pageNum}
                        containerWidth={fullPreviewWidth}
                        zoomScale={zoomScale}
                        onPageVisible={handlePageVisible}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="w-full h-full min-h-[320px] flex flex-col items-center justify-center gap-3 text-center p-4">
                    <p className="text-xs text-slate-300">
                      {isAr
                        ? 'تعذر تحميل صفحات المستند التفاعلي. اضغط لإعادة التنشيط.'
                        : 'Unable to load interactive document pages. Tap to reload.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setInternalReloadKey((prev) => prev + 1)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إعادة تحميل الصفحات' : 'Reload Pages'}</span>
                    </button>
                  </div>
                )
              ) : (
                <iframe
                  key={`full-preview-iframe-${viewerKey}-${internalReloadKey}`}
                  src={iframeSrc}
                  title={title}
                  className="w-full h-full border-0 bg-surface rounded-lg"
                  onError={onError}
                />
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  if (isTouchOrSmallViewport) {
    return (
      <div
        data-testid="in-app-pdf-mobile-reader"
        className="w-full flex flex-col bg-surface-secondary"
      >
        {/* Mobile & Tablet Touch Toolbar (Page Counter + Zoom Controls + Full Preview) */}
        <div className="px-3 py-2 bg-surface border-b border-border-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-content-secondary font-mono tabular-nums">
            <FileText className="w-3.5 h-3.5 text-brand-gold shrink-0" />
            <span>
              {numPages > 0
                ? isAr
                  ? `صفحة ${currentPage} من ${numPages}`
                  : `Page ${currentPage} of ${numPages}`
                : isAr
                  ? 'جاري تجهيز الصفحات...'
                  : 'Preparing pages...'}
            </span>
          </div>

          <div className="flex items-center gap-1 ms-auto">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoomScale <= 0.75}
              aria-label={isAr ? 'تصغير' : 'Zoom out'}
              data-testid="pdf-zoom-out-btn"
              className="w-7 h-7 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle flex items-center justify-center text-content-primary disabled:opacity-40 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleZoomReset}
              data-testid="pdf-zoom-reset-btn"
              className="px-2 h-7 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle font-mono font-bold text-[11px] text-content-primary tabular-nums cursor-pointer"
            >
              {Math.round(zoomScale * 100)}%
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoomScale >= 2.5}
              aria-label={isAr ? 'تكبير' : 'Zoom in'}
              data-testid="pdf-zoom-in-btn"
              className="w-7 h-7 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle flex items-center justify-center text-content-primary disabled:opacity-40 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoomScale(1);
                setInternalReloadKey((prev) => prev + 1);
              }}
              aria-label={isAr ? 'إعادة ضبط العارض' : 'Reset viewer'}
              className="w-7 h-7 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle flex items-center justify-center text-content-secondary hover:text-content-primary ms-0.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsFullPreviewOpen(true)}
              data-testid="pdf-full-preview-btn"
              aria-label={isAr ? 'معاينة كاملة' : 'Full Preview'}
              className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg bg-primary hover:bg-primary-hover text-white font-bold text-[11px] transition-colors cursor-pointer shrink-0 ms-1"
            >
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'معاينة كاملة' : 'Full Preview'}</span>
            </button>
          </div>
        </div>

        {/* Dedicated Touch-Isolated Scrollable PDF Viewport */}
        <div
          ref={scrollContainerRef}
          data-testid="in-app-pdf-scroll-container"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          className={`w-full ${heightClassName} overflow-y-auto overflow-x-auto overscroll-contain touch-pan-x touch-pan-y [-webkit-overflow-scrolling:touch] p-3 bg-slate-900/90`}
        >
          {isLoadingCanvas ? (
            <div className="w-full h-full min-h-[280px] flex flex-col items-center justify-center gap-2 text-slate-300">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span className="text-xs font-semibold">
                {isAr
                  ? 'جاري تحميل صفحات الدليل التطبيقي...'
                  : 'Loading study guide pages...'}
              </span>
            </div>
          ) : pdfDoc && numPages > 0 && !canvasLoadError ? (
            <div className="flex flex-col items-center">
              {Array.from({ length: numPages }, (_, idx) => idx + 1).map((pageNum) => (
                <SinglePdfPageCanvas
                  key={`${viewerKey}-${internalReloadKey}-page-${pageNum}`}
                  pdfDoc={pdfDoc}
                  pageNumber={pageNum}
                  containerWidth={containerWidth}
                  zoomScale={zoomScale}
                  onPageVisible={handlePageVisible}
                />
              ))}
            </div>
          ) : (
            <div className="w-full h-full min-h-[280px] flex flex-col items-center justify-center gap-3 text-center p-4">
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'تعذر تحميل صفحات المستند التفاعلي. اضغط لإعادة التنشيط.'
                  : 'Unable to load interactive document pages. Tap to reload.'}
              </p>
              <button
                type="button"
                onClick={() => setInternalReloadKey((prev) => prev + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isAr ? 'إعادة تحميل الصفحات' : 'Reload Pages'}</span>
              </button>
            </div>
          )}
        </div>
        {fullPreviewModal}
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col bg-surface-secondary">
      <div className="px-3 py-2 bg-surface border-b border-border-subtle flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-content-secondary font-medium truncate">
          <FileText className="w-3.5 h-3.5 text-brand-gold shrink-0" />
          <span className="truncate">{title}</span>
        </div>
        <button
          type="button"
          onClick={() => setIsFullPreviewOpen(true)}
          data-testid="pdf-full-preview-btn"
          aria-label={isAr ? 'معاينة كاملة' : 'Full Preview'}
          className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg bg-primary hover:bg-primary-hover text-white font-bold text-[11px] transition-colors cursor-pointer shrink-0 ms-auto"
        >
          <Maximize2 className="w-3.5 h-3.5 shrink-0" />
          <span>{isAr ? 'معاينة كاملة' : 'Full Preview'}</span>
        </button>
      </div>
      <iframe
        key={`${viewerKey}-${internalReloadKey}`}
        src={iframeSrc}
        title={title}
        className={`w-full ${heightClassName} border-0 bg-surface`}
        onError={onError}
      />
      {fullPreviewModal}
    </div>
  );
}
