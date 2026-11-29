'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalBody,
} from '@/components/ui/responsive-modal';
import { BookOpen, Ticket, Trophy, Users, X, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getPreferredLoginPath } from '@/lib/admin/device';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import { getUserErrorMessage } from '@/lib/user-error';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';
import { AppImage } from '@/components/ui/AppImage';

interface HowItWorksModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const HowItWorksModal: React.FC<HowItWorksModalProps> = ({
  open,
  onOpenChange,
}) => {
  const t = useTranslations('howItWorks');
  const locale = useLocale();
  const router = useRouter();
  const isAr = locale === 'ar';
  const { user, isLoggedIn, sendOtp, verifyOtp } = useAuth();
  const { data: cmsData } = useSiteWideCms();
  const siteShell = cmsData?.sections?.site_shell;

  // Presentation-level visibility switchboard: modal steps filter to active
  // features (course step always allowed; tickets/draws/partner steps gated).
  const featureFlags = useFeatureFlags();

  const [activeStep, setActiveStep] = useState(0);
  const [showAuthStage, setShowAuthStage] = useState(false);

  // Inline Auth Stage state (used only when !isLoggedIn)
  const [authSubStep, setAuthSubStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const stepColors = [
    'text-primary',
    'text-brand-gold',
    'text-amber-400',
    'text-emerald-400',
  ];

  const cmsSteps = siteShell?.how_it_works_steps || [];
  const getCmsStepField = (
    stepNum: number,
    fieldAr: 'title_ar' | 'desc_ar' | 'badge_ar',
    fieldEn: 'title_en' | 'desc_en' | 'badge_en',
    fallback: string
  ) => {
    const found = cmsSteps.find((s) => Number(s.step) === stepNum) || cmsSteps[stepNum - 1];
    if (!found) return fallback;
    const val = isAr ? found[fieldAr] : found[fieldEn];
    return val && val.trim() ? val : fallback;
  };

  const steps = [
    // Step 1 (course) is always allowed.
    {
      step: 1,
      icon: BookOpen,
      title: getCmsStepField(1, 'title_ar', 'title_en', t('step1_title')),
      desc: getCmsStepField(1, 'desc_ar', 'desc_en', t('step1_desc')),
      badge: getCmsStepField(1, 'badge_ar', 'badge_en', t('step1_badge')),
      accentColor: stepColors[0],
      image: isAr
        ? '/images/how-it-works/step-1-course-ar.jpg'
        : '/images/how-it-works/step-1-course.jpg',
    },
    // Step 2 (tickets) — hidden while the tickets ledger is deactivated.
    ...(featureFlags.tickets
      ? [
          {
            step: 2,
            icon: Ticket,
            title: getCmsStepField(2, 'title_ar', 'title_en', t('step2_title')),
            desc: getCmsStepField(2, 'desc_ar', 'desc_en', t('step2_desc')),
            badge: getCmsStepField(2, 'badge_ar', 'badge_en', t('step2_badge')),
            accentColor: stepColors[1],
            image: isAr
              ? '/images/how-it-works/step-2-tickets-ar.jpg'
              : '/images/how-it-works/step-2-tickets.jpg',
          },
        ]
      : []),
    // Step 3 (draws) — hidden while the draws section is deactivated.
    ...(featureFlags.draws_section
      ? [
          {
            step: 3,
            icon: Trophy,
            title: getCmsStepField(3, 'title_ar', 'title_en', t('step3_title')),
            desc: getCmsStepField(3, 'desc_ar', 'desc_en', t('step3_desc')),
            badge: getCmsStepField(3, 'badge_ar', 'badge_en', t('step3_badge')),
            accentColor: stepColors[2],
            image: isAr
              ? '/images/how-it-works/step-3-draws-ar.jpg'
              : '/images/how-it-works/step-3-draws.jpg',
          },
        ]
      : []),
    // Step 4 (40% partners) — hidden while referral is deactivated.
    ...(featureFlags.referral
      ? [
          {
            step: 4,
            icon: Users,
            title: getCmsStepField(4, 'title_ar', 'title_en', t('step4_title')),
            desc: getCmsStepField(4, 'desc_ar', 'desc_en', t('step4_desc')),
            badge: getCmsStepField(4, 'badge_ar', 'badge_en', t('step4_badge')),
            accentColor: stepColors[3],
            image: isAr
              ? '/images/how-it-works/step-4-partner-ar.jpg'
              : '/images/how-it-works/step-4-partner.jpg',
          },
        ]
      : []),
  ];

  // Reset stepper state whenever modal opens/closes
  useEffect(() => {
    if (open) {
      setActiveStep(0);
      setShowAuthStage(false);
      setAuthSubStep('email');
      setEmail('');
      setOtpCode('');
      setAuthError(null);
      setAuthLoading(false);
    }
  }, [open]);

  // If the user logs in while the conditional auth stage is visible, close the modal automatically
  useEffect(() => {
    if (open && showAuthStage && (isLoggedIn || Boolean(user))) {
      onOpenChange(false);
    }
  }, [open, showAuthStage, isLoggedIn, user, onOpenChange]);

  const isUserAuthenticated = isLoggedIn || Boolean(user);
  const currentStep = steps[activeStep] || steps[0];
  const isLastStep = activeStep === steps.length - 1;

  const handlePrimaryStepAction = () => {
    if (!isLastStep) {
      setActiveStep((prev) => prev + 1);
      return;
    }

    // Final step ("Get Started"):
    // Conditional Auth Rule: Only show Login/Sign-Up stage if the user is NOT logged in.
    if (isUserAuthenticated) {
      onOpenChange(false);
    } else {
      setShowAuthStage(true);
    }
  };

  const handleGoogleContinue = () => {
    onOpenChange(false);
    router.push(getPreferredLoginPath());
  };

  const handleEmailContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = email.trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@') || !targetEmail.includes('.')) {
      setAuthError(
        isAr
          ? 'يرجى إدخال عنوان بريد إلكتروني صالح.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await sendOtp(targetEmail);
      setEmail(targetEmail);
      if (res.dev_code) {
        setOtpCode(res.dev_code);
      }
      setAuthSubStep('otp');
    } catch (err) {
      setAuthError(
        getUserErrorMessage(
          err,
          locale,
          'تعذّر إرسال رمز التحقق حالياً. يرجى المحاولة مرة أخرى.',
          'Failed to send verification code. Please try again.',
          'auth'
        )
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = otpCode.trim();
    if (cleanCode.length !== 6) {
      setAuthError(
        isAr
          ? 'رمز التحقق يجب أن يتكون من 6 أرقام.'
          : 'Verification code must be 6 digits.'
      );
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      await verifyOtp(email, cleanCode);
      onOpenChange(false);
    } catch (err) {
      setAuthError(
        getUserErrorMessage(
          err,
          locale,
          'رمز التحقق غير صحيح أو منتهي الصلاحية. يرجى المحاولة مرة أخرى.',
          'Invalid or expired verification code. Please try again.',
          'auth'
        )
      );
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    if (open && typeof window !== 'undefined') {
      steps.forEach((item) => {
        if (item.image) {
          const img = new Image();
          img.src = item.image;
        }
      });
    }
  }, [open, steps]);

  return (
    <ResponsiveModal forceDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent
        hideCloseButton
        className="w-[calc(100vw-2rem)] sm:max-w-[420px] bg-surface border-border-subtle p-0 gap-0 overflow-hidden rounded-2xl shadow-2xl"
        id="how-it-works-dialog"
      >
        <ResponsiveModalHeader className="sr-only">
          <ResponsiveModalTitle id="how-it-works-title">
            {(isAr ? siteShell?.how_it_works_title_ar : siteShell?.how_it_works_title_en) || t('title')}
          </ResponsiveModalTitle>
          <ResponsiveModalDescription>{t('subtitle')}</ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <ResponsiveModalBody className="p-0">
          {/* STAGE 1..4: Visual Onboarding Card Stepper */}
          {(!showAuthStage || isUserAuthenticated) && (
            <div
              data-testid="how-it-works-stepper"
              data-active-step={currentStep.step}
              className="flex flex-col"
            >
              {/* Top Visual Artwork Stage with Smooth 3D Carousel Slide + Scale + Blur Crossfade */}
              <div className="relative aspect-[16/11] w-full bg-surface-elevated overflow-hidden select-none">
                {/* Background Skeleton Shimmer while loading */}
                <div className="absolute inset-0 bg-gradient-to-br from-surface-elevated via-surface to-surface-card animate-pulse" aria-hidden="true" />
                {steps.map((item, idx) => {
                  const isCurrent = idx === activeStep;
                  const offsetClass = isCurrent
                    ? 'opacity-100 translate-x-0 scale-100 blur-0 z-[1]'
                    : idx < activeStep
                      ? 'opacity-0 -translate-x-8 rtl:translate-x-8 scale-95 blur-[2px] pointer-events-none z-0'
                      : 'opacity-0 translate-x-8 rtl:-translate-x-8 scale-105 blur-[2px] pointer-events-none z-0';

                  return (
                    <AppImage
                      key={item.step}
                      src={item.image}
                      alt={item.title}
                      loading="eager"
                      decoding="async"
                      aria-hidden={!isCurrent}
                      data-testid={
                        isCurrent ? `how-it-works-step-image-${item.step}` : undefined
                      }
                      className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[transform,opacity,filter] ${offsetClass}`}
                    />
                  );
                })}

                {/* Top-corner Close X button */}
                <button
                  type="button"
                  data-testid="how-it-works-close-button"
                  onClick={() => onOpenChange(false)}
                  aria-label={t('close')}
                  className="absolute top-3 end-3 z-10 w-8 h-8 rounded-full bg-surface/80 hover:bg-surface text-content-secondary hover:text-content-primary flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* Step Progress Dots */}
                <div
                  role="tablist"
                  aria-label={t('title')}
                  className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5 z-10"
                >
                  {steps.map((item, idx) => {
                    const isCurrent = idx === activeStep;
                    return (
                      <button
                        key={item.step}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        data-testid={`how-it-works-step-${item.step}`}
                        onClick={() => setActiveStep(idx)}
                        aria-label={item.title}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                          isCurrent
                            ? 'w-5 bg-white'
                            : 'w-1.5 bg-white/40 hover:bg-white/70'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Bottom Text & Action Stage with Synchronized Directional Slide + Fade Transition */}
              <div className="p-5 sm:p-6 space-y-5 bg-surface">
                <div className="grid [&>*]:col-start-1 [&>*]:row-start-1 overflow-hidden">
                  {steps.map((item, idx) => {
                    const isCurrent = idx === activeStep;
                    const textOffsetClass = isCurrent
                      ? 'opacity-100 translate-x-0 scale-100 z-[1]'
                      : idx < activeStep
                        ? 'opacity-0 -translate-x-6 rtl:translate-x-6 scale-[0.98] pointer-events-none select-none z-0'
                        : 'opacity-0 translate-x-6 rtl:-translate-x-6 scale-[0.98] pointer-events-none select-none z-0';

                    return (
                      <div
                        key={item.step}
                        aria-hidden={!isCurrent}
                        className={`space-y-2 text-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[transform,opacity] ${textOffsetClass}`}
                      >
                        <h4 className="text-lg sm:text-xl font-extrabold text-content-primary leading-snug">
                          {isCurrent ? currentStep.title : item.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                          {isCurrent ? currentStep.desc : item.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Primary 13% / 87% Action Buttons */}
                <div className="flex items-center gap-2 w-full">
                  <button
                    type="button"
                    data-testid="how-it-works-prev-cta"
                    onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
                    disabled={activeStep === 0}
                    aria-label={t('previous')}
                    title={t('previous')}
                    className="w-[13%] shrink-0 h-11 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-content-primary text-xs font-bold flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40 active:scale-[0.99] cursor-pointer disabled:opacity-40 disabled:pointer-events-none px-1 truncate"
                  >
                    {t('previous')}
                  </button>
                  <button
                    type="button"
                    data-testid="how-it-works-primary-cta"
                    onClick={handlePrimaryStepAction}
                    className="w-[87%] h-11 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40 active:scale-[0.99] cursor-pointer"
                  >
                    {isLastStep ? t('getStarted') : t('next')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CONDITIONAL FINAL STAGE: Login / Sign Up (Rendered ONLY when !isUserAuthenticated) */}
          {showAuthStage && !isUserAuthenticated && (
            <div
              data-testid="how-it-works-auth-stage"
              className="relative p-6 sm:p-7 space-y-5 bg-surface"
            >
              {/* Top-corner Close X button */}
              <button
                type="button"
                data-testid="how-it-works-close-button"
                onClick={() => onOpenChange(false)}
                aria-label={t('close')}
                className="absolute top-4 end-4 w-8 h-8 rounded-full bg-surface-secondary hover:bg-surface-elevated text-content-secondary hover:text-content-primary flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="pt-2 text-center">
                <h4 className="text-xl font-extrabold text-content-primary">
                  {t('welcomeTitle')}
                </h4>
              </div>

              {/* Primary Continue with Google Button */}
              <button
                type="button"
                data-testid="how-it-works-google-btn"
                onClick={handleGoogleContinue}
                className="w-full h-12 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold flex items-center justify-center gap-2.5 transition-colors cursor-pointer shadow-xs"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>{t('continueWithGoogle')}</span>
              </button>

              {/* OR Divider */}
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border-subtle" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-content-muted">
                  {t('or')}
                </span>
                <div className="h-px flex-1 bg-border-subtle" />
              </div>

              {/* Email / OTP Form */}
              {authSubStep === 'email' ? (
                <form onSubmit={handleEmailContinue} className="space-y-2.5">
                  <div className="flex items-center gap-2 p-1.5 rounded-xl bg-surface-secondary border border-border-subtle focus-within:border-primary transition-colors">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t('emailPlaceholder')}
                      aria-label={t('emailPlaceholder')}
                      className="flex-1 min-w-0 px-3 py-2 bg-transparent text-xs sm:text-sm text-content-primary placeholder:text-content-muted outline-none border-none"
                    />
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="shrink-0 px-4 py-2 rounded-lg bg-surface hover:bg-primary hover:text-white text-content-primary border border-border-subtle text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {authLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        t('continueBtn')
                      )}
                    </button>
                  </div>
                  {authError && (
                    <p className="text-xs font-semibold text-red-500 text-center">
                      {authError}
                    </p>
                  )}
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div className="text-xs text-content-secondary text-center">
                    {isAr
                      ? `أدخل رمز التحقق المكون من 6 أرقام المرسل إلى ${email}`
                      : `Enter the 6-digit code sent to ${email}`}
                  </div>
                  <div className="flex items-center gap-2 p-1.5 rounded-xl bg-surface-secondary border border-border-subtle focus-within:border-primary transition-colors">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) =>
                        setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="000000"
                      dir="ltr"
                      className="flex-1 min-w-0 px-3 py-2 bg-transparent font-mono text-sm tracking-widest text-center text-content-primary placeholder:text-content-muted outline-none border-none"
                    />
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="shrink-0 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {authLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        t('continueBtn')
                      )}
                    </button>
                  </div>
                  {authError && (
                    <p className="text-xs font-semibold text-red-500 text-center">
                      {authError}
                    </p>
                  )}
                </form>
              )}

              {/* Footer Terms • Privacy */}
              <div className="pt-1 flex items-center justify-center gap-2 text-[11px] text-content-muted">
                <Link
                  href="/terms"
                  onClick={() => onOpenChange(false)}
                  className="hover:text-content-primary transition-colors"
                >
                  {t('terms')}
                </Link>
                <span aria-hidden="true">•</span>
                <Link
                  href="/privacy"
                  onClick={() => onOpenChange(false)}
                  className="hover:text-content-primary transition-colors"
                >
                  {t('privacy')}
                </Link>
              </div>
            </div>
          )}
        </ResponsiveModalBody>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
};
