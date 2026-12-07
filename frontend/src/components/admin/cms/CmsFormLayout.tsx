'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  Monitor,
  Smartphone,
  Layers,
} from 'lucide-react';
import {
  useAdminFeedback,
  getLastFeedbackTimestamp,
} from '@/components/admin/AdminFeedbackContext';
import { getUserErrorMessage } from '@/lib/user-error';
import { KSA_TIMEZONE } from '@/lib/timezone';
import { AppImage } from '@/components/ui/AppImage';
import { useCmsLiveDraft, setCmsLiveDraft } from '@/hooks/admin/useAdminCms';
import { HeroGrandPrizeCountdown } from '@/components/draws/HeroGrandPrizeCountdown';
import { LatestThreeWinnersRow } from '@/components/draws/LatestThreeWinnersRow';
import { FaqAccordion } from '@/components/faq/FaqAccordion';
import { ActivityTicker } from '@/components/layout/ActivityTicker';
import Footer from '@/components/layout/Footer';
import { ReferralLinkCard } from '@/components/affiliate/ReferralLinkCard';
import { resolveSocialLinks } from '@/lib/social-links';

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

interface SubBlockTab {
  id: string;
  labelAr: string;
  labelEn: string;
}

const SECTION_SUBBLOCKS: Record<string, SubBlockTab[]> = {
  hero: [
    { id: 'hero_banner', labelAr: '1. البانر الرئيسي', labelEn: '1. Hero Banner' },
    { id: 'countdown_card', labelAr: '2. بطاقة العداد التنازلي', labelEn: '2. Countdown Card' },
    { id: 'latest_winners', labelAr: '3. آخر 3 فائزين', labelEn: '3. Last 3 Winners' },
  ],
  site_shell: [
    { id: 'news_belt', labelAr: '1. شريط الأخبار المباشر', labelEn: '1. Live News Belt' },
    { id: 'how_it_works', labelAr: '2. نافذة كيف تعمل', labelEn: '2. How It Works' },
    { id: 'whatsapp', labelAr: '3. دعم واتساب', labelEn: '3. WhatsApp Support' },
    { id: 'footer', labelAr: '4. التذييل (Footer)', labelEn: '4. Footer' },
  ],
  draw_content: [
    { id: 'last_10_winners', labelAr: '1. شبكة آخر 10 فائزين', labelEn: '1. Last 10 Winners Grid' },
    { id: 'podcast_header', labelAr: '2. ترويسة لوحة الشرف والبودكاست', labelEn: '2. Hall of Fame & Podcast Header' },
  ],
  raffle_arena: [
    { id: 'draws_hero_tiers', labelAr: '1. ترويسة السحوبات والبطاقات', labelEn: '1. Draws Hero & Tier Cards' },
    { id: 'ticket_perks', labelAr: '2. مزايا التذاكر والباقات', labelEn: '2. Ticket Perks' },
    { id: 'draws_faq', labelAr: '3. أسئلة السحوبات', labelEn: '3. Draws FAQ' },
  ],
  affiliate_portal: [
    { id: 'onboarding_banner', labelAr: '1. الترحيب والبانر', labelEn: '1. Onboarding & Banner' },
    { id: 'referral_bonus', labelAr: '2. بطاقة الإحالة والمكافآت', labelEn: '2. Referral Card & Bonus' },
    { id: 'coprize_policy', labelAr: '3. قواعد 40% والسياسة', labelEn: '3. 40% Rules & Policy' },
  ],
  lesson_player: [
    { id: 'paywall_lock', labelAr: '1. شاشة حجب الدروس (Paywall)', labelEn: '1. Paywall Lock Screen' },
    { id: 'completion_banner', labelAr: '2. بانر إتمام الدورة', labelEn: '2. Completion Celebration' },
  ],
  checkout_cart: [
    { id: 'trust_gift', labelAr: '1. شارة الأمان وهدية التذاكر', labelEn: '1. Checkout Trust & Gift Notice' },
    { id: 'order_celebration', labelAr: '2. تأكيد نجاح الطلب', labelEn: '2. Order Celebration' },
  ],
  learner_dashboard: [
    { id: 'welcome_header', labelAr: '1. ترويسة الترحيب', labelEn: '1. Welcome Header' },
    { id: 'empty_courses', labelAr: '2. حالة الدورات الفارغة', labelEn: '2. Empty Courses State' },
    { id: 'unauthenticated', labelAr: '3. حالة الزائر غير المسجل', labelEn: '3. Unauthenticated State' },
  ],
  system_notices: [
    { id: 'not_found_404', labelAr: '1. حالة 404 غير موجود', labelEn: '1. 404 Not Found State' },
    { id: 'error_boundary', labelAr: '2. حالة خطأ النظام', labelEn: '2. Error Boundary State' },
  ],
};

function bindFormInputsToDraftPaths(container: HTMLElement | null, draft: Record<string, any> | null) {
  if (!container || !draft) return;
  const inputs = Array.from(
    container.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      'input, textarea, select'
    )
  );
  const usedPaths = new Set<string>();
  inputs.forEach((el) => {
    if (el.dataset.cmsBoundPath) usedPaths.add(el.dataset.cmsBoundPath);
  });

  const entries: Array<{ path: string; val: any }> = [];
  for (const [k, v] of Object.entries(draft)) {
    if (typeof v === 'string' || typeof v === 'boolean') {
      entries.push({ path: k, val: v });
    } else if (Array.isArray(v)) {
      v.forEach((item, idx) => {
        if (item && typeof item === 'object') {
          for (const [ik, iv] of Object.entries(item)) {
            if (typeof iv === 'string') {
              entries.push({ path: `${k}.${idx}.${ik}`, val: iv });
            }
          }
        } else if (typeof item === 'string') {
          entries.push({ path: `${k}.${idx}`, val: item });
        }
      });
    }
  }

  for (const el of inputs) {
    if (el.dataset.cmsBoundPath) continue;
    const isCheckbox = el instanceof HTMLInputElement && el.type === 'checkbox';
    const currentVal = isCheckbox ? el.checked : el.value;
    const match = entries.find(
      (entry) => !usedPaths.has(entry.path) && entry.val === currentVal
    );
    if (match) {
      el.dataset.cmsBoundPath = match.path;
      usedPaths.add(match.path);
    }
  }
}

function applyPathUpdate(source: Record<string, any>, path: string, nextValue: any): Record<string, any> {
  const parts = path.split('.');
  const clone: Record<string, any> = { ...source };
  if (parts.length === 1) {
    clone[parts[0]] = nextValue;
    return clone;
  }
  const [arrKey, idxStr, nestedKey] = parts;
  const idx = Number(idxStr);
  if (Array.isArray(clone[arrKey]) && !Number.isNaN(idx)) {
    const arrClone = [...clone[arrKey]];
    if (nestedKey) {
      arrClone[idx] = { ...(arrClone[idx] || {}), [nestedKey]: nextValue };
    } else {
      arrClone[idx] = nextValue;
    }
    clone[arrKey] = arrClone;
  }
  return clone;
}

export const CMS_DESKTOP_PREVIEW_WIDTH = 1280;
export const CMS_MOBILE_PREVIEW_WIDTH = 390;

export interface CmsPreviewStageGeometry {
  targetWidth: number;
  scale: number;
  isScaled: boolean;
  scaledWidth: number;
  scaledHeight: number;
  scalePercent: number;
}

export function computeCmsPreviewStageGeometry(
  viewport: 'desktop' | 'mobile',
  availableWidth: number,
  unscaledHeight: number
): CmsPreviewStageGeometry {
  const targetWidth =
    viewport === 'desktop' ? CMS_DESKTOP_PREVIEW_WIDTH : CMS_MOBILE_PREVIEW_WIDTH;
  const safeAvailable =
    Number.isFinite(availableWidth) && availableWidth > 0 ? availableWidth : targetWidth;
  const scale = Math.min(1, Number((safeAvailable / targetWidth).toFixed(4)));
  const isScaled = scale < 0.999;
  const scaledWidth = isScaled ? Math.round(targetWidth * scale) : targetWidth;
  const scaledHeight =
    Number.isFinite(unscaledHeight) && unscaledHeight > 0
      ? Math.ceil(unscaledHeight * scale)
      : 0;

  return {
    targetWidth,
    scale,
    isScaled,
    scaledWidth,
    scaledHeight,
    scalePercent: Math.round(scale * 100),
  };
}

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
  const liveDraft = useCmsLiveDraft();
  const formContainerRef = useRef<HTMLDivElement | null>(null);
  const previewHostRef = useRef<HTMLDivElement | null>(null);
  const previewStageRef = useRef<HTMLDivElement | null>(null);

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewLocale, setPreviewLocale] = useState<'ar' | 'en'>(isAr ? 'ar' : 'en');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [activeSubBlock, setActiveSubBlock] = useState<string>('');
  const [previewHostWidth, setPreviewHostWidth] = useState<number>(0);
  const [previewStageHeight, setPreviewStageHeight] = useState<number>(0);

  const sectionKey = liveDraft.section || '';
  const subBlockTabs = useMemo(() => SECTION_SUBBLOCKS[sectionKey] || [], [sectionKey]);
  const isDesktopPreview = previewViewport === 'desktop';

  const previewGeometry = useMemo(
    () =>
      computeCmsPreviewStageGeometry(
        previewViewport,
        previewHostWidth,
        previewStageHeight
      ),
    [previewViewport, previewHostWidth, previewStageHeight]
  );

  useEffect(() => {
    if (subBlockTabs.length > 0 && !subBlockTabs.some((t) => t.id === activeSubBlock)) {
      setActiveSubBlock(subBlockTabs[0].id);
    } else if (subBlockTabs.length === 0) {
      setActiveSubBlock('');
    }
  }, [subBlockTabs, activeSubBlock]);

  useEffect(() => {
    if (!isPreviewOpen) return;
    bindFormInputsToDraftPaths(formContainerRef.current, liveDraft.content);
  }, [isPreviewOpen, liveDraft.section, liveDraft.content, children]);

  useEffect(() => {
    if (!isPreviewOpen) return;
    const hostEl = previewHostRef.current;
    const stageEl = previewStageRef.current;

    const measure = () => {
      if (hostEl) {
        const nextWidth = hostEl.clientWidth;
        if (nextWidth > 0) {
          setPreviewHostWidth((prev) => (prev === nextWidth ? prev : nextWidth));
        }
      }
      if (stageEl) {
        const nextHeight = stageEl.offsetHeight;
        if (nextHeight > 0) {
          setPreviewStageHeight((prev) => (prev === nextHeight ? prev : nextHeight));
        }
      }
    };

    measure();
    const rafId = typeof window !== 'undefined' ? window.requestAnimationFrame(measure) : 0;

    if (typeof ResizeObserver === 'undefined') {
      return () => {
        if (rafId && typeof window !== 'undefined') window.cancelAnimationFrame(rafId);
      };
    }

    const observer = new ResizeObserver(() => {
      measure();
    });
    if (hostEl) observer.observe(hostEl);
    if (stageEl) observer.observe(stageEl);

    return () => {
      if (rafId && typeof window !== 'undefined') window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [
    isPreviewOpen,
    previewViewport,
    previewLocale,
    activeSubBlock,
    sectionKey,
    liveDraft.content,
  ]);

  const handleFormMutation = (e: React.FormEvent<HTMLDivElement>) => {
    if (!isPreviewOpen) return;
    const target = e.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    if (!target || !liveDraft.section || !liveDraft.content) return;
    if (!target.dataset.cmsBoundPath) {
      bindFormInputsToDraftPaths(formContainerRef.current, liveDraft.content);
    }
    const boundPath = target.dataset.cmsBoundPath;
    if (!boundPath) return;
    const isCheckbox = target instanceof HTMLInputElement && target.type === 'checkbox';
    const nextVal = isCheckbox ? target.checked : target.value;
    if (liveDraft.content[boundPath] === nextVal) return;
    const updated = applyPathUpdate(liveDraft.content, boundPath, nextVal);
    setCmsLiveDraft(liveDraft.section, updated);
  };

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

  const pAr = previewLocale === 'ar';
  const c = liveDraft.content || {};
  const pick = (arKey: string, enKey: string, fallback = '') =>
    (pAr ? c[arKey] : c[enKey]) || c[arKey] || c[enKey] || fallback;

  const isSectionHidden =
    c.is_visible === false || (sectionKey === 'site_shell' && activeSubBlock === 'news_belt' && c.ticker_enabled === false);

  const renderTargetedStage = () => {
    // 1. HERO SECTION SUB-BLOCKS
    if (sectionKey === 'hero') {
      if (activeSubBlock === 'countdown_card') {
        const countdownSummaryBar = (
          <div className="rounded-xl bg-surface border border-border-subtle p-4 flex items-center justify-between gap-3 text-xs text-content-secondary">
            <span>
              {pick(
                'timer_label_ar',
                'timer_label_en',
                pAr ? 'العد التنازلي للسحب القادم' : 'Next Draw Countdown'
              )}
            </span>
            <span className="font-bold text-primary">
              {c.timer_active === false
                ? pAr
                  ? 'العد التنازلي مخفي'
                  : 'Timer Hidden'
                : pAr
                  ? 'يظهر تلقائياً عند إضافة سحب نشط'
                  : 'Displays automatically when an active draw exists'}
            </span>
          </div>
        );

        if (isDesktopPreview) {
          return (
            <div
              data-testid="cms-hero-desktop-showcase-countdown"
              className="grid grid-cols-2 gap-6 items-start"
            >
              <div className="w-full min-w-0 opacity-75">
                <LatestThreeWinnersRow />
              </div>
              <div className="w-full min-w-0 rounded-2xl border-2 border-primary/50 bg-surface/40 p-4 space-y-3">
                <HeroGrandPrizeCountdown />
                {countdownSummaryBar}
              </div>
            </div>
          );
        }

        return (
          <div className="space-y-3">
            <HeroGrandPrizeCountdown />
            {countdownSummaryBar}
          </div>
        );
      }
      if (activeSubBlock === 'latest_winners') {
        const winnersSummaryBar = (
          <div className="rounded-xl bg-surface border border-border-subtle p-4 flex items-center justify-between gap-3 text-xs text-content-secondary">
            <span className="font-bold text-content-primary">
              {pick(
                'latest_winners_title_ar',
                'latest_winners_title_en',
                pAr ? 'آخر الفائزين في السحوبات' : 'Recent Draw Winners'
              )}
            </span>
            <span className="px-3 py-1 rounded-full bg-primary text-white font-bold">
              {pick(
                'latest_winners_cta_ar',
                'latest_winners_cta_en',
                pAr ? 'استكشف جميع الفائزين' : 'Explore all'
              )}
            </span>
          </div>
        );

        if (isDesktopPreview) {
          return (
            <div
              data-testid="cms-hero-desktop-showcase-winners"
              className="grid grid-cols-2 gap-6 items-start"
            >
              <div className="w-full min-w-0 rounded-2xl border-2 border-primary/50 bg-surface/40 p-4 space-y-3">
                <LatestThreeWinnersRow />
                {winnersSummaryBar}
              </div>
              <div className="w-full min-w-0 opacity-75">
                <HeroGrandPrizeCountdown />
              </div>
            </div>
          );
        }

        return (
          <div className="space-y-3">
            <LatestThreeWinnersRow />
            {winnersSummaryBar}
          </div>
        );
      }

      const heroImageUrl = typeof c.hero_image_url === 'string' ? c.hero_image_url.trim() : '';

      if (isDesktopPreview) {
        return (
          <div
            data-testid="cms-hero-banner-desktop-stage"
            className="rounded-2xl bg-surface border border-border-subtle p-8 space-y-6"
          >
            <div className="grid grid-cols-12 gap-8 items-center">
              <div className={`${heroImageUrl ? 'col-span-7' : 'col-span-12'} space-y-4`}>
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-sm font-bold text-primary">
                  {pick('badge_ar', 'badge_en')}
                </span>
                <h2 className="text-4xl font-black text-content-primary leading-tight">
                  {pick('heading_ar', 'heading_en')}
                </h2>
                <p className="text-base text-content-secondary leading-relaxed max-w-2xl">
                  {pick('subheading_ar', 'subheading_en')}
                </p>
                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  {pick('primary_cta_label_ar', 'primary_cta_label_en') && (
                    <span className="px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold">
                      {pick('primary_cta_label_ar', 'primary_cta_label_en')}
                    </span>
                  )}
                  {pick('secondary_cta_label_ar', 'secondary_cta_label_en') && (
                    <span className="px-5 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm font-bold">
                      {pick('secondary_cta_label_ar', 'secondary_cta_label_en')}
                    </span>
                  )}
                </div>
              </div>
              {heroImageUrl && (
                <div className="col-span-5 rounded-2xl overflow-hidden border border-border-subtle bg-surface-secondary aspect-[16/10]">
                  <AppImage
                    src={heroImageUrl}
                    alt={pick('heading_ar', 'heading_en')}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        );
      }

      return (
        <div
          data-testid="cms-hero-banner-mobile-stage"
          className="rounded-2xl bg-surface border border-border-subtle p-5 space-y-3.5"
        >
          <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary">
            {pick('badge_ar', 'badge_en')}
          </span>
          <h2 className="text-xl font-extrabold text-content-primary leading-snug">
            {pick('heading_ar', 'heading_en')}
          </h2>
          <p className="text-xs text-content-secondary leading-relaxed">
            {pick('subheading_ar', 'subheading_en')}
          </p>
          <div className="flex flex-col items-stretch gap-2.5 pt-1">
            {pick('primary_cta_label_ar', 'primary_cta_label_en') && (
              <span className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold">
                {pick('primary_cta_label_ar', 'primary_cta_label_en')}
              </span>
            )}
            {pick('secondary_cta_label_ar', 'secondary_cta_label_en') && (
              <span className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-xs font-bold">
                {pick('secondary_cta_label_ar', 'secondary_cta_label_en')}
              </span>
            )}
          </div>
          {heroImageUrl && (
            <div className="rounded-xl overflow-hidden border border-border-subtle bg-surface-secondary aspect-[16/9]">
              <AppImage
                src={heroImageUrl}
                alt={pick('heading_ar', 'heading_en')}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>
      );
    }

    // 2. SITE SHELL SUB-BLOCKS
    if (sectionKey === 'site_shell') {
      if (activeSubBlock === 'news_belt') {
        return <ActivityTicker />;
      }
      if (activeSubBlock === 'footer') {
        const previewSocialLinks = resolveSocialLinks(c);
        return (
          <div className="space-y-4">
            {!isDesktopPreview && (
              <div className="rounded-2xl bg-surface border border-border-subtle p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-content-primary">
                    {pAr
                      ? 'معاينة شريط أيقونات التواصل في قائمة الهاتف (Mobile More Drawer)'
                      : 'Mobile "More" Drawer Social Icons Row Preview'}
                  </span>
                  <span className="font-semibold text-primary tabular-nums">
                    <bdi dir="ltr">{previewSocialLinks.length}</bdi>{' '}
                    {pAr ? 'أيقونات ظاهرة' : 'visible'}
                  </span>
                </div>
                {previewSocialLinks.length > 0 ? (
                  <div
                    className={`flex items-center ${
                      previewSocialLinks.length >= 5
                        ? 'justify-between gap-2'
                        : 'justify-center gap-3'
                    } max-w-md mx-auto px-1`}
                  >
                    {previewSocialLinks.map((social) => {
                      const SocialIcon = social.icon;
                      return (
                        <a
                          key={social.id}
                          href={social.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={social.label}
                          className="w-11 h-11 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary border border-border-subtle flex items-center justify-center text-content-secondary hover:text-primary transition-colors"
                        >
                          <SocialIcon className="w-4 h-4" />
                        </a>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-content-muted text-center py-2">
                    {pAr
                      ? 'جميع منصات التواصل معطّلة حالياً — سيختفي شريط الأيقونات تلقائياً.'
                      : 'All social platforms are disabled — the social row is cleanly hidden.'}
                  </p>
                )}
              </div>
            )}
            <Footer />
          </div>
        );
      }
      if (activeSubBlock === 'whatsapp') {
        return (
          <div
            className={`rounded-2xl bg-surface border border-border-subtle flex ${
              isDesktopPreview
                ? 'flex-row items-center justify-between p-8 gap-6'
                : 'flex-col items-start justify-between p-5 gap-4'
            }`}
          >
            <div className="space-y-1">
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-emerald-400">
                {c.whatsapp_enabled !== false
                  ? pAr
                    ? 'زر واتساب مفعّل'
                    : 'WhatsApp Button Enabled'
                  : pAr
                    ? 'زر واتساب معطّل'
                    : 'WhatsApp Button Disabled'}
              </span>
              <p className={`${isDesktopPreview ? 'text-base' : 'text-sm'} font-bold text-content-primary`}>
                {pick('whatsapp_greeting_ar', 'whatsapp_greeting_en')}
              </p>
              <p className="text-xs font-mono text-content-secondary">
                <bdi dir="ltr">{c.whatsapp_url}</bdi>
              </p>
            </div>
            <span
              className={`px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shrink-0 ${
                isDesktopPreview ? '' : 'w-full text-center'
              }`}
            >
              {pick('whatsapp_button_label_ar', 'whatsapp_button_label_en')}
            </span>
          </div>
        );
      }
      const steps = Array.isArray(c.how_it_works_steps) ? c.how_it_works_steps : [];
      const stepsGridClass = isDesktopPreview
        ? steps.length >= 4
          ? 'grid-cols-4 gap-4'
          : 'grid-cols-2 gap-4'
        : 'grid-cols-1 gap-3';
      return (
        <div className={`rounded-2xl bg-surface border border-border-subtle ${isDesktopPreview ? 'p-8' : 'p-5'} space-y-4`}>
          <div>
            <h3 className={`${isDesktopPreview ? 'text-2xl' : 'text-lg'} font-extrabold text-content-primary`}>
              {pick('how_it_works_title_ar', 'how_it_works_title_en')}
            </h3>
            <p className={`${isDesktopPreview ? 'text-sm' : 'text-xs'} text-content-secondary mt-1`}>
              {pick('how_it_works_subtitle_ar', 'how_it_works_subtitle_en')}
            </p>
          </div>
          <div className={`grid ${stepsGridClass}`}>
            {steps.map((st: any, idx: number) => (
              <div key={idx} className="p-4 rounded-xl bg-surface-secondary border border-border-subtle space-y-1.5">
                <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary tabular-nums">
                  {pAr ? st.badge_ar : st.badge_en}
                </span>
                <h4 className="text-sm font-bold text-content-primary">
                  {pAr ? st.title_ar : st.title_en}
                </h4>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {pAr ? st.desc_ar : st.desc_en}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 3. FAQ ACCORDION
    if (sectionKey === 'referral_faq') {
      return <FaqAccordion kycSlot={null} className={isDesktopPreview ? 'my-6' : 'my-2'} />;
    }

    // 4. COURSES DISPLAY
    if (sectionKey === 'courses_display') {
      const cats = Array.isArray(c.custom_categories) ? c.custom_categories : [];
      return (
        <div className={`rounded-2xl bg-surface border border-border-subtle ${isDesktopPreview ? 'p-8 space-y-6' : 'p-5 space-y-4'}`}>
          <div
            className={`flex ${
              isDesktopPreview
                ? 'flex-col items-center text-center max-w-2xl mx-auto gap-2'
                : 'flex-wrap items-center justify-between gap-2'
            }`}
          >
            <div>
              <h2 className={`${isDesktopPreview ? 'text-3xl' : 'text-lg'} font-extrabold text-content-primary`}>
                {pick('section_title_ar', 'section_title_en')}
              </h2>
              <p className={`${isDesktopPreview ? 'text-sm' : 'text-xs'} text-content-secondary mt-1`}>
                {pick('section_subtitle_ar', 'section_subtitle_en')}
              </p>
            </div>
            {c.show_bundle_discount_badge !== false && (
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-amber-400 tabular-nums">
                {pick('bundle_badge_text_ar', 'bundle_badge_text_en')}
              </span>
            )}
          </div>
          {c.show_category_filter !== false && (
            <div className={`flex flex-wrap items-center ${isDesktopPreview ? 'justify-center' : ''} gap-2 pt-1`}>
              <span className="px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-bold">
                {pick('all_filter_label_ar', 'all_filter_label_en', pAr ? 'الكل' : 'All')}
              </span>
              {cats.map((cat: any, i: number) => (
                <span
                  key={cat.id || i}
                  className="px-3.5 py-1.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-secondary text-xs font-bold"
                >
                  {pAr ? cat.name_ar || cat.name_en : cat.name_en || cat.name_ar}
                </span>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 5. HALL OF FAME & MEDIA (draw_content)
    if (sectionKey === 'draw_content') {
      if (activeSubBlock === 'podcast_header') {
        return (
          <div className={`rounded-2xl bg-surface border border-border-subtle ${isDesktopPreview ? 'p-8' : 'p-5'} space-y-3`}>
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary">
              {pick('verified_badge_ar', 'verified_badge_en', pAr ? 'بث مباشر وبودكاست' : 'Live Stream & Podcast')}
            </span>
            <h3 className={`${isDesktopPreview ? 'text-2xl' : 'text-lg'} font-extrabold text-content-primary`}>
              {pick('podcast_title_ar', 'podcast_title_en')}
            </h3>
            <p className={`${isDesktopPreview ? 'text-sm max-w-3xl' : 'text-xs'} text-content-secondary leading-relaxed`}>
              {pick('podcast_description_ar', 'podcast_description_en')}
            </p>
          </div>
        );
      }
      return (
        <div className={`rounded-2xl bg-surface border border-border-subtle ${isDesktopPreview ? 'p-8' : 'p-5'} space-y-4`}>
          <div>
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-amber-400">
              {pick('hall_of_fame_badge_ar', 'hall_of_fame_badge_en')}
            </span>
            <h3 className={`${isDesktopPreview ? 'text-2xl' : 'text-lg'} font-extrabold text-content-primary mt-1`}>
              {pick('hall_of_fame_title_ar', 'hall_of_fame_title_en')}
            </h3>
            <p className={`${isDesktopPreview ? 'text-sm' : 'text-xs'} text-content-secondary mt-0.5`}>
              {pick('hall_of_fame_subtitle_ar', 'hall_of_fame_subtitle_en')}
            </p>
          </div>
          <LatestThreeWinnersRow />
        </div>
      );
    }

    // 6. AFFILIATE PORTAL SUB-BLOCKS
    if (sectionKey === 'affiliate_portal') {
      if (activeSubBlock === 'referral_bonus') {
        return (
          <ReferralLinkCard
            referralInfo={{
              learner_code: 'KNZ-PARTNER',
              custom_slug: null,
              canonical_url: 'https://knzin.com/?ref=KNZ-PARTNER',
              vanity_url: null,
              is_influencer: false,
            }}
            kpis={{
              unpaid_available_cents: 12000,
              unpaid_available_formatted: '$120.00',
              unpaid_pending_cents: 0,
              unpaid_pending_formatted: '$0.00',
              total_earned_cents: 24000,
              total_earned_formatted: '$240.00',
              total_withdrawn_cents: 12000,
              total_withdrawn_formatted: '$120.00',
              total_referred_orders_count: 12,
              active_co_prize_tickets_count: 6,
              verified_signups_count: 3,
              signup_progress_current: 3,
              signup_progress_target: 5,
              signup_bonus_tickets_earned: 2,
            }}
          />
        );
      }
      if (activeSubBlock === 'coprize_policy') {
        return (
          <div
            className={`rounded-2xl bg-surface border border-border-subtle grid ${
              isDesktopPreview ? 'grid-cols-2 gap-6 p-8' : 'grid-cols-1 gap-4 p-5'
            }`}
          >
            <div className="p-4 rounded-xl bg-surface-secondary border border-border-subtle space-y-1.5">
              <h4 className="text-sm font-bold text-emerald-400">
                {pick('coprize_rules_title_ar', 'coprize_rules_title_en')}
              </h4>
              <p className="text-xs text-content-secondary leading-relaxed">
                {pick('coprize_rules_desc_ar', 'coprize_rules_desc_en')}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-surface-secondary border border-border-subtle space-y-1.5">
              <h4 className="text-sm font-bold text-amber-400">
                {pick('policy_notice_title_ar', 'policy_notice_title_en')}
              </h4>
              <p className="text-xs text-content-secondary leading-relaxed">
                {pick('policy_notice_text_ar', 'policy_notice_text_en')}
              </p>
            </div>
          </div>
        );
      }
    }

    // 7. GENERIC TARGETED SUB-BLOCK STAGE FOR REMAINING SECTIONS
    const filterPrefix =
      activeSubBlock === 'ticket_perks'
        ? ['single_part_', 'bundle_']
        : activeSubBlock === 'draws_faq'
          ? ['faq_']
          : activeSubBlock === 'paywall_lock'
            ? ['paywall_']
            : activeSubBlock === 'completion_banner'
              ? ['completion_']
              : activeSubBlock === 'trust_gift'
                ? ['trust_', 'ticket_gift_']
                : activeSubBlock === 'order_celebration'
                  ? ['order_']
                  : activeSubBlock === 'welcome_header'
                    ? ['welcome_']
                    : activeSubBlock === 'empty_courses'
                      ? ['empty_']
                      : activeSubBlock === 'unauthenticated'
                        ? ['unauthenticated_']
                        : activeSubBlock === 'not_found_404'
                          ? ['not_found_']
                          : activeSubBlock === 'error_boundary'
                            ? ['error_']
                            : null;

    const suffix = pAr ? '_ar' : '_en';
    const entries = Object.entries(c).filter(([k, v]) => {
      if (!k.endsWith(suffix)) return false;
      if (filterPrefix && !filterPrefix.some((pref) => k.startsWith(pref))) return false;
      return (typeof v === 'string' && v.trim().length > 0) || (Array.isArray(v) && v.length > 0);
    });

    const faqList = Array.isArray(c.faq_items) ? c.faq_items : Array.isArray(c.items) ? c.items : [];

    return (
      <div className={`rounded-2xl bg-surface border border-border-subtle ${isDesktopPreview ? 'p-8 space-y-5' : 'p-5 space-y-3.5'}`}>
        {entries.map(([key, val]) => {
          const baseKey = key.slice(0, -3);
          if (Array.isArray(val)) {
            return (
              <div key={key} className="flex flex-wrap gap-2 pt-1">
                {val.map((item, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border-subtle text-xs font-semibold text-content-primary"
                  >
                    {String(item)}
                  </span>
                ))}
              </div>
            );
          }
          if (baseKey.includes('badge')) {
            return (
              <span
                key={key}
                className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary block"
              >
                {String(val)}
              </span>
            );
          }
          if (baseKey.includes('title') || baseKey.includes('headline') || baseKey.includes('heading')) {
            return (
              <h3 key={key} className={`${isDesktopPreview ? 'text-2xl' : 'text-lg'} font-extrabold text-content-primary leading-snug`}>
                {String(val)}
              </h3>
            );
          }
          if (baseKey.includes('cta') || baseKey.includes('btn')) {
            return (
              <span
                key={key}
                className={`inline-flex ${isDesktopPreview ? 'px-5 py-2.5 text-sm' : 'px-4 py-2 text-xs'} rounded-xl bg-primary text-white font-bold me-2`}
              >
                {String(val)}
              </span>
            );
          }
          return (
            <p key={key} className={`${isDesktopPreview ? 'text-sm max-w-3xl' : 'text-xs'} text-content-secondary leading-relaxed`}>
              {String(val)}
            </p>
          );
        })}

        {(activeSubBlock === 'draws_faq' || (!activeSubBlock && faqList.length > 0)) && faqList.length > 0 && (
          <div
            className={`pt-2 border-t border-border-subtle ${
              isDesktopPreview && faqList.length > 1 ? 'grid grid-cols-2 gap-3.5' : 'space-y-2'
            }`}
          >
            {faqList.map((item: any, idx: number) => (
              <div key={item.id || idx} className="p-3.5 rounded-xl bg-surface-secondary border border-border-subtle space-y-1">
                <h4 className="text-xs font-bold text-content-primary">
                  {pAr ? item.question_ar : item.question_en}
                </h4>
                <p className="text-xs text-content-secondary">
                  {pAr ? item.answer_ar : item.answer_en}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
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
                ? 'bg-primary text-white border-primary'
                : 'bg-surface border-border-subtle hover:border-primary/50 text-content-primary hover:text-primary'
            }`}
          >
            {isPreviewOpen ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>{isAr ? 'إخفاء المعاينة الموجهة' : 'Hide Section Preview'}</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-primary" />
                <span>{isAr ? 'معاينة القسم المستهدف (AR/EN)' : 'Targeted Section Preview (AR/EN)'}</span>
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
            <span className="text-xs text-content-muted hidden sm:inline-block tabular-nums">
              {isAr ? 'آخر تحديث: ' : 'Updated: '}
              {new Intl.DateTimeFormat(isAr ? 'ar' : 'en-US', {
                timeZone: KSA_TIMEZONE,
                calendar: 'gregory',
                numberingSystem: 'latn',
                hour: '2-digit',
                minute: '2-digit',
              }).format(new Date(updatedAt))}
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

      {/* Top-Positioned Targeted Section Live Preview Panel (Zero-Iframe, Real-Time Draft) */}
      {isPreviewOpen && (
        <div
          data-testid="cms-live-preview-panel"
          className="rounded-2xl bg-surface border-2 border-primary/30 shadow-lg overflow-hidden"
        >
          <div className="p-3.5 bg-surface-elevated border-b border-border-subtle flex flex-wrap items-center justify-between gap-3">
            {/* Sub-Block Tabs (for multi-part section editors) or Targeted Scope Label */}
            <div className="flex flex-wrap items-center gap-1.5" data-testid="cms-preview-subblock-tabs">
              <span className="text-xs font-extrabold text-primary me-1 inline-flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" />
                <span>{isAr ? 'معاينة الجزء المستهدف:' : 'Targeted Block:'}</span>
              </span>
              {subBlockTabs.length > 0 ? (
                subBlockTabs.map((tab) => {
                  const isSelected = activeSubBlock === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveSubBlock(tab.id)}
                      data-testid={`cms-subblock-tab-${tab.id}`}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-primary text-white'
                          : 'bg-surface text-content-secondary hover:text-content-primary border border-border-subtle'
                      }`}
                    >
                      {isAr ? tab.labelAr : tab.labelEn}
                    </button>
                  );
                })
              ) : (
                <span className="text-xs font-bold text-content-primary">{title}</span>
              )}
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
                  data-testid="cms-preview-viewport-desktop"
                  aria-pressed={previewViewport === 'desktop'}
                  aria-label={isAr ? 'معاينة سطح المكتب (1280px)' : 'Desktop View (1280px)'}
                  title={isAr ? 'معاينة سطح المكتب (1280px)' : 'Desktop View (1280px)'}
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
                  data-testid="cms-preview-viewport-mobile"
                  aria-pressed={previewViewport === 'mobile'}
                  aria-label={isAr ? 'معاينة الهاتف المحمول (390px)' : 'Mobile View (390px)'}
                  title={isAr ? 'معاينة الهاتف المحمول (390px)' : 'Mobile View (390px)'}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    previewViewport === 'mobile'
                      ? 'bg-primary text-white'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 sm:p-4 space-y-2.5">
            <div
              data-testid="cms-preview-viewport-indicator"
              className="flex items-center justify-between text-[11px] font-bold text-slate-300 px-1"
            >
              <span>
                {isDesktopPreview
                  ? isAr
                    ? 'منظور سطح المكتب (Desktop Point of View)'
                    : 'Desktop Point of View'
                  : isAr
                    ? 'منظور الهاتف المحمول (Mobile Point of View)'
                    : 'Mobile Point of View'}
              </span>
              <bdi dir="ltr" className="font-mono tabular-nums text-slate-400">
                {previewGeometry.targetWidth}px
                {previewGeometry.isScaled ? ` · ${previewGeometry.scalePercent}%` : ''}
              </bdi>
            </div>

            <div ref={previewHostRef} className="w-full overflow-hidden">
              <div
                dir="ltr"
                data-testid="cms-preview-viewport-frame"
                style={{
                  width:
                    previewHostWidth > 0
                      ? `${previewGeometry.scaledWidth}px`
                      : previewViewport === 'mobile'
                        ? '390px'
                        : '100%',
                  maxWidth: '100%',
                  height:
                    previewGeometry.isScaled && previewGeometry.scaledHeight > 0
                      ? `${previewGeometry.scaledHeight}px`
                      : undefined,
                }}
                className="relative overflow-hidden mx-auto transition-[width,height] duration-200"
              >
                <div
                  ref={previewStageRef}
                  dir={pAr ? 'rtl' : 'ltr'}
                  data-testid="cms-targeted-section-preview"
                  data-cms-preview-viewport={previewViewport}
                  style={
                    previewHostWidth > 0
                      ? {
                          width: `${previewGeometry.targetWidth}px`,
                          transform: previewGeometry.isScaled
                            ? `scale(${previewGeometry.scale})`
                            : 'none',
                          transformOrigin: '0 0',
                        }
                      : undefined
                  }
                  className={`bg-background rounded-xl overflow-hidden border border-border-subtle shadow-2xl ${
                    isDesktopPreview ? 'p-6 space-y-4' : 'p-4 space-y-3'
                  } text-start ${
                    previewHostWidth === 0
                      ? previewViewport === 'mobile'
                        ? 'w-[390px] max-w-full'
                        : 'w-full'
                      : ''
                  }`}
                >
                  {isSectionHidden && (
                    <div className="p-2.5 rounded-lg bg-surface-secondary border border-border-subtle text-xs font-bold text-amber-400">
                      {pAr
                        ? 'تنبيه: هذا القسم مخفي حالياً عن الجمهور (is_visible = false)'
                        : 'Note: This section is currently hidden on the public page (is_visible = false)'}
                    </div>
                  )}
                  <div className={isSectionHidden ? 'opacity-60' : ''}>{renderTargetedStage()}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error alert banner */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-surface border border-border-subtle text-content-primary text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-500" />
          <span>
            {getUserErrorMessage(
              errorMessage,
              locale,
              'تعذّر تحميل أو حفظ بيانات هذا القسم حالياً. يرجى المحاولة مرة أخرى.',
              'Unable to load or save this section right now. Please try again.',
              'save'
            )}
          </span>
        </div>
      )}

      {/* Main Form Body */}
      <div
        ref={formContainerRef}
        onChange={handleFormMutation}
        className="space-y-6"
      >
        {children}
      </div>

      {/* Sticky Bottom Save Dock (stays in-flow at page bottom with zero overlap over switches or inputs) */}
      <div
        data-testid="cms-sticky-save-dock"
        className="sticky bottom-3 z-30 mt-6 rounded-2xl bg-surface/95 backdrop-blur-md border border-border-subtle px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3"
      >
        <p className="text-xs font-medium text-content-secondary">
          {isAr
            ? 'احفظ تعديلاتك بعد المراجعة لتحديث المنصة مباشرة.'
            : 'Save your changes after reviewing to publish immediately.'}
        </p>
        <button
          type="button"
          onClick={handleSaveClick}
          disabled={isSaving}
          data-testid="cms-floating-save-btn"
          className="ms-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-md shadow-primary/25 transition-all disabled:opacity-50 cursor-pointer shrink-0"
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
