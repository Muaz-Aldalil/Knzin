'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useAuth } from '@/hooks/useAuth';
import { useAffiliateDashboard } from '@/hooks/useAffiliateDashboard';
import { PayoutRequestModal } from './PayoutRequestModal';
import { Copy, Check, Share2, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';

interface PartnerPromoDarkCardProps {
  onRequestPayoutClick?: () => void;
  onRequestPayout?: () => void;
  variant?: 'landing' | 'affiliate';
}

export function PartnerPromoDarkCard({
  onRequestPayoutClick,
  onRequestPayout,
  variant = 'landing',
}: PartnerPromoDarkCardProps) {
  // Presentation-level visibility: the whole partner promo hides while referral
  // is deactivated (covers landing + portal usages; portal page also redirects).
  const featureFlags = useFeatureFlags();
  const externalPayoutTrigger = onRequestPayoutClick || onRequestPayout;
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { user, isLoggedIn } = useAuth();
  const { kpis, referralInfo, commissionPolicy } = useAffiliateDashboard();
  const [copied, setCopied] = useState(false);
  const [showMinWithdrawTooltip, setShowMinWithdrawTooltip] = useState(false);
  const [isInternalModalOpen, setIsInternalModalOpen] = useState(false);
  const tooltipTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (!featureFlags.referral) {
    return null;
  }

  const unpaidAvailableCents = kpis?.unpaid_available_cents ?? 0;
  const minimumPayoutCents = commissionPolicy?.minimum_payout_cents ?? 1500;
  const minimumPayoutFormatted = commissionPolicy?.minimum_payout_formatted ?? '$15.00';
  const isEligibleForPayout = isLoggedIn && unpaidAvailableCents >= minimumPayoutCents;

  const balanceFormatted = kpis?.unpaid_available_formatted || '$0.00';
  const learnerCode =
    referralInfo?.learner_code || user?.learnerCode || user?.learner_code || '';

  useEffect(() => {
    return () => {
      if (tooltipTimeoutRef.current) {
        clearTimeout(tooltipTimeoutRef.current);
      }
    };
  }, []);

  const triggerMinWithdrawTooltip = () => {
    setShowMinWithdrawTooltip(true);
    if (tooltipTimeoutRef.current) {
      clearTimeout(tooltipTimeoutRef.current);
    }
    tooltipTimeoutRef.current = setTimeout(() => {
      setShowMinWithdrawTooltip(false);
    }, 3500);
  };

  const handlePayoutButtonClick = () => {
    if (!isEligibleForPayout) {
      triggerMinWithdrawTooltip();
      return;
    }

    setShowMinWithdrawTooltip(false);
    if (externalPayoutTrigger) {
      externalPayoutTrigger();
    } else {
      setIsInternalModalOpen(true);
    }
  };

  const buildReferralUrl = (): string => {
    if (referralInfo?.vanity_url) return referralInfo.vanity_url;
    if (referralInfo?.canonical_url) return referralInfo.canonical_url;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://knzin.com';
    return learnerCode
      ? `${origin}/${locale}?ref=${encodeURIComponent(learnerCode)}`
      : `${origin}/${locale}`;
  };

  const handleCopyAffiliateLink = async () => {
    const url = buildReferralUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(
        isAr
          ? 'تم نسخ رابط الشراكة (40% عمولة) بنجاح!'
          : '40% Partner referral link copied!'
      );
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error(isAr ? 'تعذر نسخ الرابط' : 'Failed to copy link');
    }
  };

  return (
    <section
      data-testid={`partner-promo-dark-card-${variant}`}
      dir={isAr ? 'rtl' : 'ltr'}
      className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-7 text-center space-y-4 transition-colors"
    >
      <div className="max-w-2xl mx-auto space-y-3">
        <h2
          data-testid="partner-promo-heading"
          className="text-lg sm:text-2xl font-extrabold text-content-primary tracking-tight"
        >
          {isAr
            ? 'شارك واربح 40% + تذاكر مجانية!'
            : 'Share & Earn 40% + Free Tickets!'}
        </h2>

        <p
          data-testid="partner-promo-description"
          className="text-xs sm:text-sm text-content-secondary leading-relaxed font-medium"
        >
          {isAr
            ? 'دعوة كل 3 أشخاص تمنحك تذكرة مجانية + 40% عمولة مالية فورية من مشترياتهم! (الحد الأدنى للسحب 15$)'
            : 'Inviting every 3 people grants you 1 free ticket + 40% instant cash commission on their purchases! ($15 min payout)'}
        </p>

        {/* Semantic Balance Box (Light in Light Mode, Dark in Dark Mode) */}
        <div
          data-testid="partner-promo-balance-box"
          className="w-full max-w-md mx-auto py-3 px-4 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary font-extrabold text-sm sm:text-base tabular-nums"
        >
          <span>{isAr ? 'رصيدك الحالي:' : 'Your Current Balance:'} </span>
          <bdi dir="ltr" className="text-primary font-black">
            {balanceFormatted}
          </bdi>
        </div>

        {/* Action Buttons */}
        <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 max-w-md mx-auto">
          {/* Request Payout Button with Disabled State & Click Tooltip */}
          <div className="relative flex-1 flex">
            {showMinWithdrawTooltip && !isEligibleForPayout && (
              <div
                role="tooltip"
                data-testid="partner-promo-min-withdraw-tooltip"
                aria-label="Minimum withdraw is $15"
                className="absolute bottom-full inset-x-0 mx-auto mb-2 w-max max-w-[260px] px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-content-primary text-xs font-bold shadow-lg z-20 pointer-events-none"
              >
                <span>
                  {isAr
                    ? 'الحد الأدنى للسحب هو 15$ (Minimum withdraw is $15)'
                    : 'Minimum withdraw is $15'}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handlePayoutButtonClick}
              aria-disabled={!isEligibleForPayout}
              data-testid="partner-promo-payout-btn"
              className={`w-full min-h-11 px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2 ${
                isEligibleForPayout
                  ? 'bg-primary hover:bg-primary-hover text-white cursor-pointer'
                  : 'bg-surface-secondary text-content-muted border border-border-subtle opacity-60 cursor-not-allowed'
              }`}
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'طلب سحب الأموال' : 'Request Payout'}</span>
            </button>
          </div>

          {isLoggedIn && learnerCode ? (
            <button
              type="button"
              onClick={handleCopyAffiliateLink}
              data-testid="partner-promo-copy-link-btn"
              className="min-h-11 px-4 py-3 rounded-xl bg-surface-secondary hover:border-border border border-border-subtle text-content-primary font-bold text-xs sm:text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{isAr ? 'تم النسخ!' : 'Copied!'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-primary shrink-0" />
                  <span>{isAr ? 'نسخ رابط الشراكة' : 'Copy Partner Link'}</span>
                </>
              )}
            </button>
          ) : (
            <Link
              href="/affiliate"
              data-testid="partner-promo-explore-link"
              className="min-h-11 px-4 py-3 rounded-xl bg-surface-secondary hover:border-border border border-border-subtle text-content-primary font-bold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4 text-primary shrink-0" />
              <span>{isAr ? 'بوابة الشركاء 40%' : '40% Partner Hub'}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Self-Contained Withdrawal Modal when used without an external parent modal */}
      {!externalPayoutTrigger && (
        <PayoutRequestModal
          isOpen={isInternalModalOpen}
          onClose={() => setIsInternalModalOpen(false)}
          unpaidAvailableCents={unpaidAvailableCents}
          minimumPayoutCents={minimumPayoutCents}
          minimumPayoutFormatted={minimumPayoutFormatted}
        />
      )}
    </section>
  );
}
