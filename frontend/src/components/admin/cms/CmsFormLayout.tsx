'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Save,
  AlertCircle,
  ExternalLink,
  Eye,
  EyeOff,
  RotateCw,
  Monitor,
  Smartphone,
  Globe,
} from 'lucide-react';
import {
  useAdminFeedback,
  getLastFeedbackTimestamp,
} from '@/components/admin/AdminFeedbackContext';

interface CmsFormLayoutProps {
  title: string;
  description: string;
  icon: React.ElementType;
  isSaving: boolean;
  isSaved?: boolean;
  errorMessage?: string | null;
  updatedAt?: string | null;
  targetRoute?: string;
  onSave: () => void | Promise<void>;
  children: React.ReactNode;
}

const PREVIEW_PAGES = [
  { id: 'home', path: '/', labelAr: '1. الرئيسية والدورات (/)', labelEn: '1. Courses & Home (/)' },
  { id: 'draws', path: '/draws', labelAr: '2. السحوبات والجوائز (/draws)', labelEn: '2. Draws & Prizes (/draws)' },
  { id: 'affiliate', path: '/affiliate', labelAr: '3. الشركاء 40% (/affiliate)', labelEn: '3. 40% Partners (/affiliate)' },
] as const;

export function CmsFormLayout({
  title,
  description,
  icon: Icon,
  isSaving,
  isSaved,
  errorMessage,
  updatedAt,
  targetRoute = '/',
  onSave,
  children,
}: CmsFormLayoutProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const { showSuccess, showError } = useAdminFeedback();

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewLocale, setPreviewLocale] = useState<'ar' | 'en'>(isAr ? 'ar' : 'en');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewRoute, setPreviewRoute] = useState<string>(() => {
    if (targetRoute?.startsWith('/raffle') || targetRoute?.startsWith('/draws')) return '/draws';
    if (targetRoute?.startsWith('/affiliate')) return '/affiliate';
    return targetRoute || '/';
  });
  const [iframeRefreshKey, setIframeRefreshKey] = useState(0);

  // Automatically refresh the live preview iframe after saving changes
  useEffect(() => {
    if (isSaved && isPreviewOpen) {
      setIframeRefreshKey((k) => k + 1);
    }
  }, [isSaved, isPreviewOpen]);

  const handleSaveClick = async () => {
    const feedbackBefore = getLastFeedbackTimestamp();
    try {
      await onSave();
      if (getLastFeedbackTimestamp() === feedbackBefore) {
        showSuccess(
          isAr
            ? `تم حفظ التغييرات في "${title}" بنجاح.`
            : `Changes in "${title}" have been saved successfully.`
        );
      }
    } catch (err) {
      showError(err);
    }
  };

  const resolvedPreviewUrl = previewRoute.startsWith('/')
    ? `/${previewLocale}${previewRoute === '/' ? '' : previewRoute}`
    : `/${previewLocale}/${previewRoute}`;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-20">
      {/* Header & Breadcrumb */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border-subtle pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-content-muted mb-1.5">
            <Link
              href={`/${locale}/admin/landing`}
              className="hover:text-primary flex items-center gap-1 transition-colors"
            >
              <BackArrow className="w-3.5 h-3.5" />
              <span>{isAr ? 'استوديو محتوى الصفحات (CMS)' : 'Pages CMS Studio'}</span>
            </Link>
            <span>/</span>
            <span className="text-content-secondary">{title}</span>
          </div>

          <h1 className="text-2xl font-bold text-content-primary flex items-center gap-2.5">
            <Icon className="w-6 h-6 text-primary shrink-0" />
            <span>{title}</span>
          </h1>
          <p className="text-sm text-content-secondary mt-1">{description}</p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setIsPreviewOpen((prev) => !prev)}
            data-testid="cms-toggle-live-preview-btn"
            className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              isPreviewOpen
                ? 'bg-primary/15 border-primary text-primary'
                : 'bg-surface border-border-subtle hover:border-primary/50 text-content-primary hover:text-primary'
            }`}
          >
            {isPreviewOpen ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>{isAr ? 'إخفاء المعاينة الحية' : 'Hide Live Preview'}</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-primary" />
                <span>{isAr ? 'معاينة حية داخلية (AR/EN)' : 'Live Page Preview (AR/EN)'}</span>
              </>
            )}
          </button>

          {targetRoute && (
            <Link
              href={
                targetRoute.startsWith('/') && !targetRoute.startsWith(`/${locale}`)
                  ? `/${locale}${targetRoute}`
                  : targetRoute
              }
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface border border-border-subtle hover:border-primary/50 text-content-primary hover:text-primary text-xs font-semibold transition-all shadow-xs"
              title={isAr ? 'فتح الصفحة في نافذة جديدة' : 'Open Live Page in New Tab'}
            >
              <ExternalLink className="w-3.5 h-3.5 text-primary" />
              <span>{isAr ? 'فتح الصفحة الحية' : 'Open Live Page'}</span>
            </Link>
          )}

          {updatedAt && (
            <span className="text-xs text-content-muted hidden sm:inline-block">
              {isAr ? 'آخر تحديث: ' : 'Updated: '}
              {new Date(updatedAt).toLocaleTimeString(locale, {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}

          <button
            type="button"
            onClick={handleSaveClick}
            disabled={isSaving}
            data-testid="cms-save-changes-btn"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-md transition-all disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{isAr ? 'جارِ الحفظ...' : 'Saving...'}</span>
              </>
            ) : isSaved ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>{isAr ? 'تم الحفظ بنجاح' : 'Saved!'}</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{isAr ? 'حفظ التعديلات' : 'Save Changes'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Live Preview Panel (Courses / Draws / Affiliate + AR/EN + Desktop/Mobile) */}
      {isPreviewOpen && (
        <div
          data-testid="cms-live-preview-panel"
          className="rounded-2xl bg-surface border-2 border-primary/30 shadow-lg overflow-hidden space-y-0"
        >
          <div className="p-3.5 bg-surface-elevated border-b border-border-subtle flex flex-wrap items-center justify-between gap-3">
            {/* Page Switcher */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold text-primary me-1 inline-flex items-center gap-1">
                <Globe className="w-3.5 h-3.5" />
                <span>{isAr ? 'معاينة الصفحة:' : 'Preview Page:'}</span>
              </span>
              {PREVIEW_PAGES.map((p) => {
                const isSelected =
                  previewRoute === p.path ||
                  (p.path === '/' && previewRoute.startsWith('/#'));
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPreviewRoute(p.path)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary text-white'
                        : 'bg-surface text-content-secondary hover:text-content-primary border border-border-subtle'
                    }`}
                  >
                    {isAr ? p.labelAr : p.labelEn}
                  </button>
                );
              })}
            </div>

            {/* Locale & Viewport Controls */}
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center rounded-lg bg-surface border border-border-subtle p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewLocale('ar')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    previewLocale === 'ar'
                      ? 'bg-primary text-white'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  العربية (RTL)
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLocale('en')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    previewLocale === 'en'
                      ? 'bg-primary text-white'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  English (LTR)
                </button>
              </div>

              <div className="inline-flex items-center rounded-lg bg-surface border border-border-subtle p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewViewport('desktop')}
                  title="Desktop View"
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    previewViewport === 'desktop'
                      ? 'bg-primary text-white'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('mobile')}
                  title="Mobile View"
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    previewViewport === 'mobile'
                      ? 'bg-primary text-white'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIframeRefreshKey((k) => k + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface hover:bg-surface-secondary border border-border-subtle text-xs font-bold text-content-primary transition-colors cursor-pointer"
                title={isAr ? 'تحديث المعاينة' : 'Refresh Preview'}
              >
                <RotateCw className="w-3.5 h-3.5 text-primary" />
                <span className="hidden sm:inline">{isAr ? 'تحديث' : 'Refresh'}</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 flex justify-center">
            <div
              className={`bg-background rounded-xl overflow-hidden border border-border-subtle shadow-2xl transition-all duration-300 ${
                previewViewport === 'mobile' ? 'w-[390px] h-[640px]' : 'w-full h-[560px]'
              }`}
            >
              <iframe
                key={`${resolvedPreviewUrl}-${iframeRefreshKey}`}
                src={resolvedPreviewUrl}
                title={isAr ? 'معاينة حية للصفحة' : 'Live Page Preview'}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Error alert banner */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-500/10 text-rose-400 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Form Body */}
      <div className="space-y-6">{children}</div>

      {/* Single Floating Save Button at Bottom-End */}
      <div className="fixed bottom-6 end-6 z-40">
        <button
          type="button"
          onClick={handleSaveClick}
          disabled={isSaving}
          data-testid="cms-floating-save-btn"
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-xl shadow-primary/30 transition-all disabled:opacity-50 cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{isAr ? 'جارِ الحفظ...' : 'Saving...'}</span>
            </>
          ) : isSaved ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-white" />
              <span>{isAr ? 'تم الحفظ بنجاح' : 'Saved!'}</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>{isAr ? 'حفظ التعديلات' : 'Save Changes'}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
