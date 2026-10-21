'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import {
  ShieldCheck,
  FileText,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Trophy,
  Ticket,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';

export default function WinnerKycPage() {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const { user, isLoading } = useAuth();
  const { notifications } = useNotifications(1, 20, 'all', Boolean(user), Boolean(user), 'all');

  const [fullName, setFullName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [querySerial, setQuerySerial] = useState<string | null>(null);

  useEffect(() => {
    const initialName = user?.display_name || user?.displayName || '';
    if (initialName && !fullName) {
      setFullName(initialName);
    }
  }, [user?.display_name, user?.displayName, fullName]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    // Normalize Eastern Arabic numerals (٠-٩ / ۰-۹) to standard ASCII digits (0-9)
    const normalized = rawValue
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776));

    // Only allow digits (0-9) and the plus sign (+)
    const hasInvalidChar = /[^0-9+]/.test(normalized);
    const sanitized = normalized.replace(/[^0-9+]/g, '');

    setPhone(sanitized);
    setPhoneError(hasInvalidChar);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const serial = params.get('serial');
    if (serial) setQuerySerial(serial);
  }, []);

  // Resolve winner notification details from inbox or query parameter
  const winnerContext = useMemo(() => {
    const winnerNotif = notifications.find((n) => n.entity_type === 'winner');
    const meta = (winnerNotif?.metadata || {}) as Record<string, unknown>;
    const serial =
      querySerial ||
      (typeof meta.winning_ticket_serial === 'string' ? meta.winning_ticket_serial : null);
    const prizeTitle = isRtl
      ? (meta.prize_title_ar as string) || (meta.prize_title_en as string) || null
      : (meta.prize_title_en as string) || (meta.prize_title_ar as string) || null;
    const prizeUsd =
      typeof meta.prize_valuation_usd === 'number' ? meta.prize_valuation_usd : null;

    if (!serial && !winnerNotif) return null;
    return {
      serial,
      prizeTitle,
      prizeUsd,
    };
  }, [notifications, querySerial, isRtl]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !nationalId.trim() || !phone.trim()) return;
    setSubmitted(true);
  };

  if (isLoading) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center text-muted-foreground text-sm">
        {isRtl ? 'جاري التحميل...' : 'Loading...'}
      </div>
    );
  }

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="max-w-xl mx-auto py-8 px-4">
      <div className="mb-6">
        <Link
          href="/notifications"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          {isRtl ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
          <span>{isRtl ? 'العودة إلى الإشعارات' : 'Back to Notifications'}</span>
        </Link>
      </div>

      {/* Celebratory Winner Ticket Context Banner (when arriving from WinnerKycNotification) */}
      {winnerContext && (
        <div
          data-testid="winner-kyc-context-banner"
          className="mb-5 p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-600 dark:text-amber-400">
              <Trophy className="w-4 h-4 shrink-0" />
              <span>
                {isRtl ? 'فائز رسمي موثق في سحب كَنزين' : 'Official KNZiN Draw Winner'}
              </span>
            </span>

            {winnerContext.serial && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-background border border-amber-500/40 text-xs font-mono font-black text-primary">
                <Ticket className="w-3.5 h-3.5 text-amber-500" />
                <bdi dir="ltr">{winnerContext.serial}</bdi>
              </span>
            )}
          </div>

          {winnerContext.prizeTitle && (
            <p className="text-sm font-black text-foreground">
              {isRtl ? 'الجائزة الفائزة: ' : 'Winning Prize: '}
              <bdi>{winnerContext.prizeTitle}</bdi>
              {winnerContext.prizeUsd ? (
                <span className="ms-2 font-mono text-emerald-600 dark:text-emerald-400">
                  <bdi dir="ltr">(${winnerContext.prizeUsd.toLocaleString()} USD)</bdi>
                </span>
              ) : null}
            </p>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="p-6 border-b border-border bg-primary/5 flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-foreground">
              {isRtl
                ? 'التحقق من الهوية لاستلام الجائزة (KYC)'
                : 'Winner Identity Verification (KYC)'}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              {isRtl
                ? 'تهانينا للفائزين في سحوبات كنزين! يرجى تأكيد بيانات هويتك الرسمية ومعلومات الاتصال ليتمكن فريق تسليم الجوائز من التواصل معك وتوثيق التسليم الرسمي.'
                : 'Congratulations! Please confirm your official identity details and contact information so our prize fulfillment team can verify and arrange your prize delivery.'}
            </p>
          </div>
        </div>

        {submitted ? (
          <div className="p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-base font-extrabold text-foreground">
              {isRtl ? 'تم استلام طلب التحقق من الهوية بنجاح' : 'KYC Verification Submitted'}
            </h2>
            <p className="mt-2 text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
              {isRtl
                ? 'تم تسجيل بياناتك لدى قسم تسليم الجوائز والتحقق القانوني في منصة كنزين. سيتواصل معك فريقنا المختص قريباً عبر رقم الهاتف المسجل لاستكمال إجراءات تسليم الجائزة.'
                : 'Your verification details have been recorded with our legal and prize fulfillment team. We will contact you shortly via your registered phone number.'}
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Link
                href="/tickets"
                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors"
              >
                {isRtl ? 'عرض تذاكري' : 'View My Tickets'}
              </Link>
              <Link
                href="/draws"
                className="px-4 py-2 rounded-xl bg-muted text-foreground text-xs font-bold hover:bg-muted/80 transition-colors"
              >
                {isRtl ? 'ساحة السحوبات' : 'Draws Arena'}
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-xs text-amber-600 dark:text-amber-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {isRtl
                  ? 'يجب أن يتطابق الاسم الكامل ورقم البطاقة الوطنية أو جواز السفر مع الوثيقة الرسمية السارية المفعول عند الاستلام.'
                  : 'Your full legal name and National ID / Passport number must match the valid official document presented upon prize collection.'}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5">
                {isRtl ? 'الاسم الثلاثي الكامل (كما في الهوية الرسمية)' : 'Full Legal Name (as on Official ID)'}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={isRtl ? 'أدخل الاسم الثلاثي واللقب' : 'Enter your full legal name'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1.5">
                  {isRtl ? 'رقم البطاقة الوطنية أو جواز السفر' : 'National ID / Passport Number'}
                </label>
                <input
                  type="text"
                  required
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  placeholder={isRtl ? 'رقم الوثيقة الرسمية' : 'Document ID Number'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1.5">
                  {isRtl ? 'المحافظة / المدينة' : 'Governorate / City'}
                </label>
                <input
                  type="text"
                  required
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  placeholder={isRtl ? 'أدخل المحافظة أو المدينة...' : 'Enter governorate or city...'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5">
                {isRtl ? 'رقم الهاتف الفعّال للتواصل المباشر' : 'Active Phone Number'}
              </label>
              <input
                type="tel"
                inputMode="tel"
                required
                value={phone}
                onChange={handlePhoneChange}
                placeholder="+1234567890"
                dir="ltr"
                aria-invalid={phoneError}
                aria-describedby={phoneError ? 'kyc-phone-error' : undefined}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-background text-sm text-foreground focus:outline-hidden focus:ring-2 text-start transition-colors ${
                  phoneError
                    ? 'border-rose-500 focus:ring-rose-500/30'
                    : 'border-border focus:ring-primary/40'
                }`}
              />
              {phoneError && (
                <p
                  id="kyc-phone-error"
                  data-testid="kyc-phone-error"
                  role="alert"
                  className="mt-1.5 text-xs font-semibold text-rose-500 flex items-center gap-1.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isRtl
                      ? 'يُسمح بإدخال الأرقام وعلامة (+) فقط في رقم الهاتف.'
                      : 'Only numbers and the plus sign (+) are allowed in the phone number.'}
                  </span>
                </p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>
                  {isRtl
                    ? 'إرسال بيانات التحقق للمراجعة القانونية'
                    : 'Submit KYC Details for Legal Verification'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
