'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useAuth } from '@/hooks/useAuth';
import { useAffiliateDashboard } from '@/hooks/useAffiliateDashboard';
import { Copy, Check, Share2 } from 'lucide-react';
import { toast } from 'sonner';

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
  const handlePayoutTrigger = onRequestPayoutClick || onRequestPayout;
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { user, isLoggedIn } = useAuth();
  const { kpis, referralInfo } = useAffiliateDashboard();
  const [copied, setCopied] = useState(false);

  const balanceFormatted = kpis?.unpaid_available_formatted || '$0.00';
  const learnerCode =
    referralInfo?.learner_code || user?.learnerCode || user?.learner_code || '';

  const buildReferralUrl = (): string => {
    if (referralInfo?.vanity_url) return referralInfo.vanity_url;
    if (referralInfo?.canonical_url) return referralInfo.canonical_url;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://knzin.com';
    return learnerCode ? `${origin}/${locale}?ref=${encodeURIComponent(learnerCode)}` : `${origin}/${locale}`;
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
      className="relative overflow-hidden rounded-2xl bg-[#111521] border border-amber-500/40 p-5 sm:p-7 text-center shadow-lg space-y-4"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-amber-500/5 via-transparent to-amber-500/10"
      />

      <div className="relative z-10 max-w-2xl mx-auto space-y-3">
        <h2
          data-testid="partner-promo-heading"
          className="text-lg sm:text-2xl font-extrabold text-amber-400 tracking-tight"
        >
          {isAr
            ? '🤝 شارك واربح 40% + تذاكر مجانية!'
            : '🤝 Share & Earn 40% + Free Tickets!'}
        </h2>

        <p
          data-testid="partner-promo-description"
          className="text-xs sm:text-sm text-slate-300 leading-relaxed font-medium"
        >
          {isAr
            ? 'دعوة كل 3 أشخاص تمنحك تذكرة مجانية 🎟️ + 40% عمولة مالية فورية من مشترياتهم! (الحد الأدنى للسحب 15$)'
            : 'Inviting every 3 people grants you 1 free ticket 🎟️ + 40% instant cash commission on their purchases! ($15 min payout)'}
        </p>

        {/* Gold Outlined Balance Box */}
        <div
          data-testid="partner-promo-balance-box"
          className="w-full max-w-md mx-auto py-3 px-4 rounded-xl bg-slate-950/90 border border-amber-500/60 text-amber-400 font-extrabold text-sm sm:text-base tabular-nums"
        >
          <span>{isAr ? 'رصيدك الحالي:' : 'Your Current Balance:'} </span>
          <bdi dir="ltr" className="text-amber-300 font-black">
            {balanceFormatted}
          </bdi>
        </div>

        {/* Action Buttons */}
        <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 max-w-md mx-auto">
          {handlePayoutTrigger ? (
            <button
              type="button"
              onClick={handlePayoutTrigger}
              data-testid="partner-promo-payout-btn"
              className="flex-1 min-h-11 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm transition-all shadow-md cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <span>{isAr ? '💳 طلب سحب الأموال' : '💳 Request Payout'}</span>
            </button>
          ) : (
            <Link
              href={isLoggedIn ? '/affiliate' : '/auth/login?redirect=/affiliate'}
              data-testid="partner-promo-payout-link"
              className="flex-1 min-h-11 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm transition-all shadow-md inline-flex items-center justify-center gap-2"
            >
              <span>{isAr ? '💳 طلب سحب الأموال' : '💳 Request Payout'}</span>
            </Link>
          )}

          {isLoggedIn && learnerCode ? (
            <button
              type="button"
              onClick={handleCopyAffiliateLink}
              data-testid="partner-promo-copy-link-btn"
              className="min-h-11 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-bold text-xs sm:text-sm transition-all cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{isAr ? 'تم النسخ!' : 'Copied!'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>{isAr ? 'نسخ رابط الشراكة' : 'Copy Partner Link'}</span>
                </>
              )}
            </button>
          ) : (
            <Link
              href="/affiliate"
              data-testid="partner-promo-explore-link"
              className="min-h-11 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-bold text-xs sm:text-sm transition-all inline-flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'بوابة الشركاء 40%' : '40% Partner Hub'}</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
