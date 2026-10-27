'use client';

import React, { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { DetailedCourse, useCourseDetail } from '@/hooks/useCatalog';
import CoursePartList from '@/components/catalog/CoursePartList';
import CheckoutBottomSheet, { CheckoutItemData } from '@/components/checkout/CheckoutBottomSheet';
import { LearningOutcomes } from '@/components/course/LearningOutcomes';
import { CourseProgressBar } from '@/components/course/CourseProgressBar';
import { fetchCourseProgress } from '@/lib/progress';
import {
  Loader2,
  AlertCircle,
  ArrowRight,
  Check,
  ShieldCheck,
  PlayCircle,
  Share2,
  Settings,
  Bookmark,
  Ticket,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { Link } from '@/i18n/routing';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { useLearnerDashboard } from '@/hooks/useLearnerDashboard';
import { useAuth } from '@/hooks/useAuth';
import { useAdminAccess } from '@/hooks/admin/useAdminAccess';
import { useSavedCourses } from '@/hooks/useSavedCourses';
import {
  buildReferralShareMessage,
  shareOrCopyReferralMessage,
} from '@/lib/referral-share';
import { getStoredReferralCode } from '@/lib/referral-cookie';

interface CourseDetailClientViewProps {
  slug: string;
  initialCourse: DetailedCourse | null;
}

export default function CourseDetailClientView({ slug, initialCourse }: CourseDetailClientViewProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const t = useTranslations('catalog');
  const tCommon = useTranslations('common');
  const { data: cmsData } = useSiteWideCms();
  const courseDetail = cmsData?.sections?.course_detail;
  const affiliatePortalCms = cmsData?.sections?.affiliate_portal;
  const { user, token } = useAuth();
  const { isAdmin: hasAdminAccess } = useAdminAccess(token);
  const isUserAdmin = Boolean(user?.is_admin || user?.isAdmin || hasAdminAccess);
  const isUserInfluencer = Boolean(user?.is_influencer || user?.isInfluencer);
  const canExploreAll = Boolean(
    isUserAdmin ||
      isUserInfluencer ||
      user?.can_explore_all_courses ||
      user?.canExploreAllCourses
  );

  const { isSaved, toggleSave } = useSavedCourses();

  const [checkoutItem, setCheckoutItem] = useState<CheckoutItemData | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [studentProgress, setStudentProgress] = useState<number>(0);
  const [isShared, setIsShared] = useState(false);

  const learnerCode =
    (user as unknown as { learner_code?: string; learnerCode?: string } | null)?.learner_code ??
    (user as unknown as { learner_code?: string; learnerCode?: string } | null)?.learnerCode ??
    getStoredReferralCode() ??
    null;

  const {
    data: course,
    isLoading,
    isError,
    error,
  } = useCourseDetail(slug, initialCourse || undefined);

  const { enrolledCourses } = useLearnerDashboard();
  const currentEnrolled = enrolledCourses.find((c) => c.slug === slug || c.course_id === course?.id);
  const isFreeCourse = Boolean(course && course.bundle_price_cents === 0);
  const isBundleEnrolled = Boolean(
    currentEnrolled?.entitlement_type === 'bundle' || isFreeCourse || canExploreAll
  );
  const ownedPartIds = currentEnrolled?.owned_part_ids ?? [];
  const ownedPartNumbers = currentEnrolled?.owned_part_numbers ?? [];
  const resumePartNumber = currentEnrolled?.resume_part_number ?? 1;

  React.useEffect(() => {
    let mounted = true;
    fetchCourseProgress(slug).then((progressMap) => {
      if (mounted && progressMap) {
        const partsCount = course?.parts?.length || course?.parts_count || 1;
        const completedParts = Object.values(progressMap).filter((p) => p.is_completed).length;
        const currentPart = Object.values(progressMap).find((p) => !p.is_completed && p.percent_complete > 0);
        const inProgressContribution = currentPart ? (currentPart.percent_complete / 100) : 0;
        const total = Math.round(((completedParts + inProgressContribution) / partsCount) * 100);
        setStudentProgress(Math.min(100, Math.max(0, total)));
      }
    });
    return () => {
      mounted = false;
    };
  }, [slug, course]);

  // Restore pending checkout after returning from login or ?buyPart= query param (Req 10)
  React.useEffect(() => {
    try {
      if (typeof window !== 'undefined' && course?.id) {
        const pending = sessionStorage.getItem('knzin_pending_checkout');
        if (pending) {
          const item = JSON.parse(pending);
          if (item.courseId === course.id) {
            sessionStorage.removeItem('knzin_pending_checkout');
            setCheckoutItem(item);
            setIsCheckoutOpen(true);
            return;
          }
        }

        const searchParams = new URLSearchParams(window.location.search);
        const buyPartRaw = searchParams.get('buyPart');
        if (buyPartRaw && course.parts && course.parts.length > 0 && !isBundleEnrolled) {
          const requestedPartNumber = parseInt(buyPartRaw, 10);
          const targetPart = course.parts.find((p) => p.part_number === requestedPartNumber);
          const isFree = targetPart
            ? targetPart.is_free !== undefined
              ? targetPart.is_free
              : targetPart.part_number === 1
            : false;
          if (targetPart && !isFree) {
            const courseTitleResolved = locale === 'ar' ? course.title_ar : course.title_en;
            const partTitleResolved = locale === 'ar' ? targetPart.title_ar : targetPart.title_en;
            setCheckoutItem({
              courseId: course.id,
              courseTitle: courseTitleResolved,
              itemType: 'part',
              partId: targetPart.id,
              partNumber: targetPart.part_number,
              partTitle: partTitleResolved,
              priceCents: targetPart.part_price_cents,
              promotionalTickets: targetPart.part_promotional_tickets,
              displayPriceLabel: `$${(targetPart.part_price_cents / 100).toFixed(2)}`,
            });
            setIsCheckoutOpen(true);
          }
        }
      }
    } catch {}
  }, [course, isBundleEnrolled, locale]);

  // State 1: Loading (only when no initialCourse is available)
  if (isLoading && !course) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-content-secondary">
        <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
        <p className="text-sm font-semibold">{tCommon('loading')}</p>
      </div>
    );
  }

  // State 2: Error
  if (isError || !course) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 rounded-2xl bg-surface border border-border-subtle text-center">
        <AlertCircle className="w-10 h-10 text-danger mx-auto mb-3" />
        <h2 className="text-base font-bold text-content-primary">
          {locale === 'ar' ? 'لم يتم العثور على الدورة المطلوبة' : 'Course Not Found'}
        </h2>
        <p className="mt-1 text-xs text-content-secondary">
          {(error as any)?.message || (locale === 'ar' ? 'تأكد من صحة الرابط أو تصفح باقي الدورات المتاحة.' : 'Please verify the link or browse our available courses.')}
        </p>
        <div className="mt-5">
          <Link
            href="/"
            className="inline-flex items-center px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors"
          >
            {locale === 'ar' ? 'تصفح دليل الدورات' : 'Browse Course Catalog'}
          </Link>
        </div>
      </div>
    );
  }

  // State 3: Success
  const title = locale === 'ar' ? course.title_ar : course.title_en;
  const description = locale === 'ar' ? course.description_ar : course.description_en;
  const purchaseCount = course.purchase_count ?? 2397;
  const originalBundleCents = course.original_bundle_price_cents ?? 1200;
  const courseSaved = isSaved(course.slug);

  const handleToggleSaveCourse = () => {
    const added = toggleSave({
      slug: course.slug,
      title_ar: course.title_ar,
      title_en: course.title_en,
      priceUsd: Number((course.bundle_price_cents / 100).toFixed(2)),
      tickets: course.bundle_promotional_tickets,
      coverImageUrl: course.cover_image_url,
      itemType: 'course',
    });

    toast.success(
      added
        ? isAr
          ? 'تم حفظ الدورة في المحفوظات (منصة التعلم)'
          : 'Course saved to My Learning Hub'
        : isAr
          ? 'تمت إزالة الدورة من المحفوظات'
          : 'Course removed from Saved Courses'
    );
  };

  const handleBundleCheckout = () => {
    setCheckoutItem({
      courseId: course.id,
      courseTitle: title,
      itemType: 'bundle',
      priceCents: course.bundle_price_cents,
      promotionalTickets: course.bundle_promotional_tickets,
      displayPriceLabel: `$${(course.bundle_price_cents / 100).toFixed(2)}`,
    });
    setIsCheckoutOpen(true);
  };

  const handlePartCheckout = (item: CheckoutItemData) => {
    setCheckoutItem(item);
    setIsCheckoutOpen(true);
  };

  const handleShareCourse = async () => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://knzin.com';
    const refQuery = learnerCode ? `?ref=${encodeURIComponent(learnerCode)}` : '';
    const courseUrl = `${origin}/${locale}/courses/${course.slug}${refQuery}`;
    const customTemplate = isAr
      ? affiliatePortalCms?.share_message_template_ar
      : affiliatePortalCms?.share_message_template_en;

    const message = buildReferralShareMessage(courseUrl, locale, customTemplate);
    await shareOrCopyReferralMessage(message, true);
    setIsShared(true);
    setTimeout(() => setIsShared(false), 2200);
    toast.success(
      isAr
        ? 'تم نسخ رسالة المشاركة الجاهزة مع رابط الإحالة (40%)!'
        : 'Ready referral message copied with your 40% partner link!'
    );
  };

  return (
    <div className="space-y-8 pb-40 lg:pb-28">
      {/* Back Link & Optional Admin/Influencer Quick-Inspect Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-content-secondary hover:text-primary transition-colors"
        >
          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180" />
          <span>{locale === 'ar' ? 'العودة لجميع الدورات' : 'Back to all courses'}</span>
        </Link>

        <div className="flex items-center gap-2 flex-wrap">
          {isUserInfluencer && !isUserAdmin && (
            <span
              data-testid="influencer-course-access-badge"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-gold/15 border border-brand-gold/30 text-brand-gold text-xs font-extrabold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'حساب مؤثر معتمد — جميع الأجزاء مفتوحة للمعاينة والتسويق' : 'Verified Influencer — All Parts Unlocked'}</span>
            </span>
          )}

          {isUserAdmin && (
            <div
              data-testid="admin-course-quick-inspect-bar"
              className="flex items-center gap-2 flex-wrap"
            >
              <Link
                href={`/courses/${course.slug}/learn?part=1`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-primary text-xs font-bold transition-colors"
              >
                <PlayCircle className="w-3.5 h-3.5 text-emerald-500" />
                <span>{isAr ? 'معاينة محتوى الدورة' : 'Preview Course Content'}</span>
              </Link>
              <Link
                href="/admin/courses"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-colors"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>{isAr ? 'إدارة الدورة في لوحة التحكم' : 'Manage in Admin Catalog'}</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Top Golden Full-Package Banner (per Simplified Course View requirement) */}
      <div
        data-testid="course-top-full-package-banner"
        className="rounded-2xl border-2 border-brand-gold/60 bg-gradient-to-r from-[#1e1a0f] via-[#131722] to-[#1e1a0f] p-4 sm:p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-gold">
              <Sparkles className="w-4 h-4" />
              <span>
                {isFreeCourse
                  ? isAr
                    ? 'دورة مجانية مفتوحة بالكامل'
                    : 'Free Course — Fully Unlocked'
                  : isAr
                    ? `العرض الذهبي: اشترِ الباقة الكاملة بـ $${(course.bundle_price_cents / 100).toFixed(0)} فقط واحصل على ${course.bundle_promotional_tickets} تذكرة`
                    : `Golden Offer: Get the Full Package for $${(course.bundle_price_cents / 100).toFixed(0)} & receive ${course.bundle_promotional_tickets} tickets`}
              </span>
            </span>
          </div>
          <p className="text-xs text-slate-300">
            {isFreeCourse
              ? isAr
                ? 'جميع أجزاء هذه الدورة متاحة مجاناً للقراءة والاستماع داخل التطبيق.'
                : 'All parts of this course are available for free in-app reading and listening.'
              : isAr
                ? `فتح فوري لجميع الأجزاء (${course.parts?.length || course.parts_count || 6} أجزاء) + ${course.bundle_promotional_tickets} تذاكر سحب مرفقة.`
                : `Instant access to all ${course.parts?.length || course.parts_count || 6} parts + ${course.bundle_promotional_tickets} included draw tickets.`}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleSaveCourse}
            data-testid="course-detail-save-btn"
            aria-label={isAr ? 'حفظ الدورة في المحفوظات' : 'Save course to favorites'}
            className={`min-h-11 px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              courseSaved
                ? 'bg-brand-gold/20 border-brand-gold text-brand-gold'
                : 'bg-white/5 border-white/15 text-slate-200 hover:text-white'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${courseSaved ? 'fill-brand-gold' : ''}`} />
            <span>{courseSaved ? (isAr ? 'محفوظة' : 'Saved') : (isAr ? 'حفظ' : 'Save')}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShareCourse()}
            data-testid="course-detail-top-share-btn"
            className="min-h-11 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-100 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-brand-gold" />
            <span>{isShared ? (isAr ? 'تم النسخ!' : 'Copied!') : (isAr ? 'مشاركة (40%)' : 'Share (40%)')}</span>
          </button>

          {!isBundleEnrolled && !isFreeCourse && (
            <button
              type="button"
              onClick={handleBundleCheckout}
              data-testid="course-top-buy-bundle-btn"
              className="min-h-11 px-5 py-2.5 rounded-xl bg-brand-gold hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-black transition-all cursor-pointer font-mono tabular-nums"
            >
              {isAr
                ? `شراء الباقة ($${(course.bundle_price_cents / 100).toFixed(2)} = ${course.bundle_promotional_tickets} تذكرة)`
                : `Buy Package ($${(course.bundle_price_cents / 100).toFixed(2)} = ${course.bundle_promotional_tickets} Tickets)`}
            </button>
          )}
        </div>
      </div>

      {/* Hero Header & Bundle Feature Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Course Info (2 cols) */}
        <div className="lg:col-span-2 space-y-3">
          {/* Borderless inline social proof counter (Law 1: NO-TEXT-BADGES) — hidden when user already owns the course */}
          <div className="flex flex-wrap items-center gap-4 text-xs">
            {!isBundleEnrolled && ownedPartIds.length === 0 && (
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-content-secondary font-semibold tabular-nums">
                {t('purchasedCount', { count: purchaseCount.toLocaleString() })}
              </span>
            )}
            <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-brand-gold font-bold tabular-nums">
              <Ticket className="w-3.5 h-3.5" />
              <span>
                {course.bundle_promotional_tickets} {tCommon('ticket')}
              </span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-content-primary tracking-tight leading-tight">
            {title}
          </h1>

          <p className="text-sm sm:text-base text-content-secondary leading-relaxed">
            {description}
          </p>

          <div className="pt-1 flex flex-wrap gap-4 text-xs text-content-secondary">
            <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {locale === 'ar'
                  ? `شامل ${course.parts?.length || course.parts_count || 6} أجزاء تطبيقية (PDF + ملخصات صوتية داخل التطبيق)`
                  : `Includes ${course.parts?.length || course.parts_count || 6} modules (In-App PDF Guides + Audio Summaries)`}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {locale === 'ar' ? 'دخول فوري مدى الحياة بدون اشتراك' : 'Instant lifetime access without subscription'}
              </span>
            </span>
          </div>

          {/* CMS Golden Guarantee Banner */}
          {courseDetail && courseDetail.is_visible !== false && (
            <div className="p-4 rounded-xl bg-surface-secondary border border-border-subtle flex items-start gap-3 mt-4">
              <ShieldCheck className="w-5 h-5 text-brand-gold shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center bg-transparent border-0 p-0 text-[11px] font-bold text-brand-gold">
                    {isAr ? courseDetail.guarantee_badge_ar : courseDetail.guarantee_badge_en}
                  </span>
                  <span className="text-content-muted">·</span>
                  <span className="text-xs font-bold text-content-primary">
                    {isAr ? courseDetail.guarantee_headline_ar : courseDetail.guarantee_headline_en}
                  </span>
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {isAr ? courseDetail.guarantee_description_ar : courseDetail.guarantee_description_en}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Full Bundle Purchase Card or Enrolled State Card */}
        {isBundleEnrolled ? (
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle text-content-primary space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-emerald-400">
                {isFreeCourse
                  ? isAr
                    ? 'دورة مجانية مفتوحة'
                    : 'Free Unlocked Course'
                  : canExploreAll && !currentEnrolled
                    ? isAr
                      ? 'صلاحية استكشاف كاملة (أدمن / مؤثر)'
                      : 'Full Explorer Access (Admin / Influencer)'
                    : isAr
                      ? 'أنت مشترك في الحقيبة الكاملة'
                      : 'Full Bundle Enrolled'}
              </span>
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-brand-gold text-xs font-semibold tabular-nums">
                {course.bundle_promotional_tickets} {tCommon('ticket')}
              </span>
            </div>

            <div>
              <h4 className="text-base font-extrabold text-content-primary">
                {isAr ? 'جميع أجزاء الدورة متاحة لك الآن' : 'All Course Parts Are Unlocked'}
              </h4>
              <p className="mt-1 text-xs text-content-secondary leading-relaxed">
                {isAr
                  ? `يمكنك فتح أي جزء أدناه لقراءة الوصف وملف الـ PDF والاستماع للشرح الصوتي مباشرة داخل التطبيق.`
                  : `You can open any part below to read its description, in-app PDF, and audio summary directly inside the app.`}
              </p>
            </div>

            <Link
              href={`/courses/${course.slug}/learn?part=${resumePartNumber}`}
              className="w-full min-h-11 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <PlayCircle className="w-4 h-4" />
              <span>
                {studentProgress > 0
                  ? (isAr ? `متابعة التعلم (${studentProgress}%)` : `Continue Learning (${studentProgress}%)`)
                  : (isAr ? 'ابدأ التعلم الآن' : 'Start Learning Now')}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => void handleShareCourse()}
              data-testid="course-detail-share-referral-btn"
              className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-primary text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-brand-gold" />
              <span>
                {isShared
                  ? isAr
                    ? 'تم نسخ رسالة المشاركة!'
                    : 'Referral Message Copied!'
                  : isAr
                    ? 'شارك الكورس واكسب 40%'
                    : 'Share Course & Earn 40%'}
              </span>
            </button>
          </div>
        ) : (
          <div className="p-5 rounded-xl bg-surface border border-border-subtle text-content-primary space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary">
                {(isAr ? courseDetail?.bundle_promo_badge_ar : courseDetail?.bundle_promo_badge_en) || t('bundleOffer')}
              </span>
              <span className="inline-flex items-center bg-transparent border-0 p-0 text-brand-gold text-xs font-bold tabular-nums">
                {course.bundle_promotional_tickets} {tCommon('ticket')}
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-2 tabular-nums">
                <bdi dir="ltr" className="text-2xl sm:text-3xl font-extrabold text-content-primary font-mono">
                  ${(course.bundle_price_cents / 100).toFixed(2)}
                </bdi>
                {originalBundleCents > course.bundle_price_cents && (
                  <bdi dir="ltr" className="text-sm text-content-muted line-through font-mono">
                    ${(originalBundleCents / 100).toFixed(2)}
                  </bdi>
                )}
              </div>
              <p className="mt-1 text-xs text-emerald-400 font-medium">
                {t('bundleSavings')}
              </p>
            </div>

            <button
              onClick={handleBundleCheckout}
              className="w-full min-h-11 py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center justify-center transition-colors cursor-pointer"
            >
              <span>{t('buyBundle')}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShareCourse()}
              data-testid="course-detail-share-referral-btn"
              className="w-full min-h-11 py-2.5 px-4 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-primary text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-brand-gold" />
              <span>
                {isShared
                  ? isAr
                    ? 'تم نسخ رسالة المشاركة!'
                    : 'Referral Message Copied!'
                  : isAr
                    ? 'شارك الكورس واكسب 40%'
                    : 'Share Course & Earn 40%'}
              </span>
            </button>

            <p className="text-[11px] text-content-muted text-center leading-relaxed">
              {locale === 'ar'
                ? `يشمل جميع الأجزاء الـ ${course.parts?.length || course.parts_count || 6} كاملة + ${course.bundle_promotional_tickets} تذاكر سحب مرفقة في السحوبات الكبرى.`
                : `Includes all ${course.parts?.length || course.parts_count || 6} parts + ${course.bundle_promotional_tickets} included draw tickets.`}
            </p>
          </div>
        )}
      </div>

      {/* Curriculum Syllabus & Simplified Modular Parts Explorer (Placed right after top package per screenshot) */}
      <div className="pt-2">
        <CoursePartList
          courseId={course.id}
          courseTitle={title}
          courseTitleAr={course.title_ar}
          courseTitleEn={course.title_en}
          courseSlug={course.slug}
          parts={course.parts || []}
          onSelectPart={handlePartCheckout}
          isCourseEnrolled={isBundleEnrolled}
          canExploreAll={canExploreAll}
          ownedPartIds={ownedPartIds}
          ownedPartNumbers={ownedPartNumbers}
          resumePartNumber={resumePartNumber}
        />
      </div>

      {/* What You'll Learn: Vocational Outcomes Panel (Text only, icons removed) */}
      <LearningOutcomes
        slug={slug}
        titleAr={course.title_ar}
        headerTitle={(isAr ? courseDetail?.learning_outcomes_header_ar : courseDetail?.learning_outcomes_header_en) || undefined}
        outcomes={
          course.outcomes && course.outcomes.length > 0
            ? course.outcomes.map((o: any) => ({
                title: locale === 'ar' ? (o.title_ar || o.title) : (o.title_en || o.title || o.title_ar),
                description: locale === 'ar' ? (o.desc_ar || o.description) : (o.desc_en || o.description || o.desc_ar),
                icon: o.icon || 'wrench',
              }))
            : undefined
        }
      />

      {/* Sticky Bottom Progress & Buy Bar */}
      <CourseProgressBar
        courseTitle={title}
        courseSlug={course.slug}
        percentComplete={studentProgress || currentEnrolled?.overall_progress_percentage || 0}
        bundlePriceUsd={course.bundle_price_cents / 100}
        promotionalTickets={course.bundle_promotional_tickets}
        onBuyBundle={handleBundleCheckout}
        isEnrolled={isBundleEnrolled}
        resumePartNumber={resumePartNumber}
        ownedPartsCount={currentEnrolled?.owned_parts_count ?? 0}
        totalActiveParts={currentEnrolled?.total_active_parts ?? (course.parts?.length || course.parts_count || 6)}
      />

      {/* Checkout Bottom Sheet */}
      {checkoutItem && (
        <CheckoutBottomSheet
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          item={checkoutItem}
        />
      )}
    </div>
  );
}
