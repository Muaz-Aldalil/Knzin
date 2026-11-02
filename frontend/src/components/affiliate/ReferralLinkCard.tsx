'use client';

import { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import {
  Copy,
  Check,
  Link as LinkIcon,
  Sparkles,
  Tag,
  Share2,
  MessageSquareShare,
} from 'lucide-react';
import { ReferralInfo, AffiliateKpis } from '@/hooks/useAffiliateDashboard';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import {
  buildReferralShareMessage,
  shareOrCopyReferralMessage,
} from '@/lib/referral-share';

interface ReferralLinkCardProps {
  referralInfo: ReferralInfo;
  kpis?: AffiliateKpis | null;
}

export function ReferralLinkCard({ referralInfo, kpis }: ReferralLinkCardProps) {
  const t = useTranslations('affiliate');
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [campaignTag, setCampaignTag] = useState('');

  const { data: cmsData } = useSiteWideCms();
  const affiliatePortalCms = cmsData?.sections?.affiliate_portal;
  const customTemplate = isRtl
    ? affiliatePortalCms?.share_message_template_ar
    : affiliatePortalCms?.share_message_template_en;

  const readyShareMessage = buildReferralShareMessage(
    referralInfo.canonical_url,
    locale,
    customTemplate
  );

  const accountsCreatedTotal = kpis?.accounts_created_count ?? 0;
  const referredBuyersTotal = kpis?.referred_buyers_count ?? kpis?.verified_signups_count ?? 0;
  const signupCurrent = kpis?.signup_progress_current ?? (referredBuyersTotal % 3);
  const signupTarget = kpis?.signup_progress_target ?? 3;
  const bonusTicketsEarned = kpis?.signup_bonus_tickets_earned ?? 0;
  const progressPercent = Math.min(100, Math.round((signupCurrent / Math.max(1, signupTarget)) * 100));

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    }
  };

  const handleShareReadyMessage = async (preferNativeShare: boolean) => {
    const result = await shareOrCopyReferralMessage(readyShareMessage, preferNativeShare);
    setCopiedType('ready_message');
    setTimeout(() => setCopiedType(null), 2200);
    if (result === 'copied') {
      toast.success(
        isRtl
          ? 'تم نسخ رسالة المشاركة الجاهزة مع رابط الإحالة الخاص بك!'
          : 'Ready referral message copied with your tracking link!'
      );
    }
  };

  const getCampaignUrl = () => {
    const cleanTag = campaignTag.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    if (!cleanTag) return referralInfo.canonical_url;
    const delimiter = referralInfo.canonical_url.includes('?') ? '&' : '?';
    return `${referralInfo.canonical_url}${delimiter}campaign=${encodeURIComponent(cleanTag)}`;
  };

  return (
    <div id="referral" className="scroll-mt-24 bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-xs">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-surface-secondary text-primary flex items-center justify-center">
          <LinkIcon className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-content-primary">
            {(isRtl
              ? affiliatePortalCms?.referral_card_title_ar
              : affiliatePortalCms?.referral_card_title_en) || t('referralLinkCardTitle')}
          </h3>
          <p className="text-xs text-content-secondary">
            {(isRtl
              ? affiliatePortalCms?.referral_card_subtitle_ar
              : affiliatePortalCms?.referral_card_subtitle_en) || t('subtitle', { rate: '40%' })}
          </p>
        </div>
      </div>

      {/* Anonymous Referred Users Summary & Purchase-Gated Bonus Progress Tracker (X/3 Course Buyers -> 1 Draw Ticket) */}
      <div className="mb-6 p-4 rounded-2xl bg-surface-secondary border border-border-subtle space-y-3.5">
        <div className="grid grid-cols-2 gap-2.5">
          <div
            data-testid="referral-accounts-created-stat"
            className="p-3 rounded-xl bg-surface border border-border-subtle flex flex-col justify-between"
          >
            <span className="text-[11px] font-semibold text-content-secondary">
              {isRtl ? 'حسابات أُنشئت عبر رابطك' : 'Accounts Created via Link'}
            </span>
            <span className="mt-1 text-lg sm:text-xl font-black text-content-primary tabular-nums">
              {accountsCreatedTotal}
            </span>
          </div>
          <div
            data-testid="referral-course-buyers-stat"
            className="p-3 rounded-xl bg-surface border border-border-subtle flex flex-col justify-between"
          >
            <span className="text-[11px] font-semibold text-content-secondary">
              {isRtl ? 'مشترون اشتروا دورات' : 'Users Who Bought Courses'}
            </span>
            <span className="mt-1 text-lg sm:text-xl font-black text-emerald-500 tabular-nums">
              {referredBuyersTotal}
            </span>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-content-primary">
              {isRtl
                ? `تقدم مكافأة التذكرة المجانية: ${signupCurrent} / ${signupTarget} مشترين للدورات`
                : `Free Bonus Ticket Progress: ${signupCurrent} / ${signupTarget} course buyers`}
            </span>
            <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-semibold text-brand-gold tabular-nums">
              {isRtl
                ? `تذاكر مكافأة الدعوة المكتسبة: ${bonusTicketsEarned}`
                : `Invite Bonus Tickets Earned: ${bonusTicketsEarned}`}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-surface overflow-hidden border border-border-subtle/60">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-content-secondary gap-2">
            <span>
              {isRtl
                ? 'تذكرة سحب مجانية عن كل 3 مستخدمين أنشأوا حساباً واشتروا دورات عبر رابطك'
                : '1 Free Draw Ticket for every 3 referred users who created an account and bought courses'}
            </span>
            <span className="tabular-nums font-mono shrink-0">
              {isRtl ? `المشترون: ${referredBuyersTotal}` : `Buyers: ${referredBuyersTotal}`}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {/* Canonical Link */}
        <div>
          <label className="block text-xs font-semibold text-content-secondary mb-1.5">
            {referralInfo.learner_code ? `Code: ${referralInfo.learner_code}` : t('referralLinkCardTitle')}
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 min-w-0 bg-surface-secondary/70 rounded-xl px-4 py-3 text-xs sm:text-sm text-content-primary font-mono select-all break-all sm:truncate">
              <bdi dir="ltr">{referralInfo.canonical_url}</bdi>
            </div>
            <button
              onClick={() => copyToClipboard(referralInfo.canonical_url, 'canonical')}
              className="min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-3 bg-primary hover:bg-primary-hover text-white text-sm font-semibold rounded-xl transition-all shadow-xs cursor-pointer shrink-0"
              type="button"
            >
              {copiedType === 'canonical' ? (
                <>
                  <Check className="w-4 h-4 text-white" />
                  <span>{t('copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{t('copyLink')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Pre-Written 40% Persuasive Referral Share Message */}
        <div className="p-4 rounded-2xl bg-surface-secondary border border-border-subtle space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquareShare className="w-4 h-4 text-brand-gold shrink-0" />
              <span className="text-xs font-bold text-content-primary">
                {isRtl
                  ? 'رسالة المشاركة الترويجية الجاهزة (مع رابط إحالتك)'
                  : 'Ready-to-Share Promotional Pitch (with your referral link)'}
              </span>
            </div>
          </div>

          <pre className="whitespace-pre-wrap font-sans text-xs text-content-secondary leading-relaxed bg-surface p-3.5 rounded-xl border border-border-subtle select-all text-start">
            {readyShareMessage}
          </pre>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleShareReadyMessage(false)}
              data-testid="copy-ready-referral-message-btn"
              className="min-h-11 flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer"
            >
              {copiedType === 'ready_message' ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>{isRtl ? 'تم نسخ الرسالة الجاهزة!' : 'Ready Message Copied!'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{isRtl ? 'نسخ الرسالة الجاهزة مع الرابط' : 'Copy Ready Message & Link'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleShareReadyMessage(true)}
              data-testid="share-ready-referral-message-btn"
              className="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface hover:bg-surface-elevated border border-border-subtle text-content-primary text-xs font-bold transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-primary" />
              <span>{isRtl ? 'مشاركة مباشرة' : 'Share Directly'}</span>
            </button>
          </div>
        </div>

        {/* Vanity URL (if available) */}
        {referralInfo.vanity_url && (
          <div>
            <label className="block text-xs font-semibold text-content-secondary mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-accent-gold" />
              <span>{t('customSlug')}</span>
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-surface-secondary/70 rounded-xl px-4 py-3 text-sm text-content-primary font-mono select-all truncate">
                <bdi dir="ltr">{referralInfo.vanity_url}</bdi>
              </div>
              <button
                onClick={() => copyToClipboard(referralInfo.vanity_url!, 'vanity')}
                className="min-h-11 inline-flex items-center gap-1.5 px-4 py-3 bg-surface-secondary hover:bg-surface-elevated text-content-primary text-sm font-semibold rounded-xl transition-all cursor-pointer"
                type="button"
              >
                {copiedType === 'vanity' ? (
                  <>
                    <Check className="w-4 h-4 text-success" />
                    <span>{t('copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>{t('copyLink')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* UTM Campaign Tag Builder */}
        <div className="pt-4 border-t border-border-subtle">
          <label className="block text-xs font-semibold text-content-secondary mb-1.5 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-primary" />
            <span>{t('campaignBuilder')}</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={campaignTag}
              onChange={(e) => setCampaignTag(e.target.value)}
              placeholder={t('campaignPlaceholder')}
              className="flex-1 bg-surface-secondary border border-border-subtle rounded-xl px-4 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:outline-hidden focus:border-primary"
            />
            {campaignTag.trim() && (
              <button
                onClick={() => copyToClipboard(getCampaignUrl(), 'campaign')}
                className="min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-surface-secondary hover:bg-surface-elevated text-content-primary text-sm font-semibold rounded-xl transition-all cursor-pointer"
                type="button"
              >
                {copiedType === 'campaign' ? (
                  <>
                    <Check className="w-4 h-4 text-success" />
                    <span>{t('copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>{t('copyLink')}</span>
                  </>
                )}
              </button>
            )}
          </div>
          {campaignTag.trim() && (
            <div className="mt-2 text-xs font-mono text-content-muted truncate bg-surface-secondary/70 p-2 rounded-lg">
              <bdi dir="ltr">{getCampaignUrl()}</bdi>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
