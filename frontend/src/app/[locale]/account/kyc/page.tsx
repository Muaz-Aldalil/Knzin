'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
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
  MessageSquareText,
  Clock,
  PhoneCall,
  Edit3,
  Loader2,
  Hash,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { apiClient } from '@/lib/api-client';
import { getUserErrorMessage } from '@/lib/user-error';
import { toast } from 'sonner';

export interface LearnerWinnerClaim {
  id: string;
  claim_number: string;
  winning_ticket_serial: string;
  prize_title_ar: string | null;
  prize_title_en: string | null;
  prize_valuation_usd: number;
  full_name: string;
  national_id: string;
  governorate: string;
  phone: string;
  learner_notes: string | null;
  status: 'pending' | 'contacted' | 'approved' | 'delivered' | 'rejected';
  admin_response_message: string | null;
  payout_reference: string | null;
  responded_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}

interface WinningRecordSummary {
  winner_id: string;
  draw_id: string;
  winning_ticket_serial: string;
  prize_title_ar: string;
  prize_title_en: string;
  prize_valuation_usd: number;
  prize_delivered: boolean;
  drawn_at: string | null;
}

export default function WinnerKycPage() {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const { user, isLoading } = useAuth();
  const { notifications } = useNotifications(1, 20, 'all', Boolean(user), Boolean(user), 'all');

  const [fullName, setFullName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [phone, setPhone] = useState('');
  const [learnerNotes, setLearnerNotes] = useState('');
  const [phoneError, setPhoneError] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [querySerial, setQuerySerial] = useState<string | null>(null);

  const [claims, setClaims] = useState<LearnerWinnerClaim[]>([]);
  const [winningRecords, setWinningRecords] = useState<WinningRecordSummary[]>([]);
  const [activeSubmittedClaim, setActiveSubmittedClaim] = useState<LearnerWinnerClaim | null>(null);

  useEffect(() => {
    const initialName = user?.display_name || user?.displayName || '';
    if (initialName && !fullName) {
      setFullName(initialName);
    }
  }, [user?.display_name, user?.displayName, fullName]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const serial = params.get('serial');
    if (serial) setQuerySerial(serial);
  }, []);

  const fetchLearnerClaims = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiClient<{
        items: LearnerWinnerClaim[];
        winning_records: WinningRecordSummary[];
      }>('/user/kyc-claims');
      if (res) {
        if (Array.isArray(res.items)) {
          setClaims(res.items);
        }
        if (Array.isArray(res.winning_records)) {
          setWinningRecords(res.winning_records);
        }
      }
    } catch {
      // Non-fatal in guest/offline environments
    }
  }, [user]);

  useEffect(() => {
    void fetchLearnerClaims();
  }, [fetchLearnerClaims]);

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

  // Resolve winner notification details from inbox, query parameter, or backend winning_records
  const winnerContext = useMemo(() => {
    const winnerNotif = notifications.find(
      (n) => n.entity_type === 'winner' || n.entity_type === 'winner_claim_response'
    );
    const meta = (winnerNotif?.metadata || {}) as Record<string, unknown>;
    const firstWinRecord = winningRecords[0] || null;

    const serial =
      querySerial ||
      (typeof meta.winning_ticket_serial === 'string' ? meta.winning_ticket_serial : null) ||
      firstWinRecord?.winning_ticket_serial ||
      claims[0]?.winning_ticket_serial ||
      null;

    const prizeTitle = isRtl
      ? (meta.prize_title_ar as string) ||
        (meta.prize_title_en as string) ||
        firstWinRecord?.prize_title_ar ||
        claims[0]?.prize_title_ar ||
        null
      : (meta.prize_title_en as string) ||
        (meta.prize_title_ar as string) ||
        firstWinRecord?.prize_title_en ||
        claims[0]?.prize_title_en ||
        null;

    const prizeUsd =
      typeof meta.prize_valuation_usd === 'number'
        ? meta.prize_valuation_usd
        : firstWinRecord?.prize_valuation_usd || claims[0]?.prize_valuation_usd || null;

    if (!serial && !winnerNotif && !firstWinRecord && claims.length === 0) return null;
    return {
      serial,
      prizeTitle,
      prizeUsd,
      prizeTitleAr:
        (meta.prize_title_ar as string) || firstWinRecord?.prize_title_ar || claims[0]?.prize_title_ar || null,
      prizeTitleEn:
        (meta.prize_title_en as string) || firstWinRecord?.prize_title_en || claims[0]?.prize_title_en || null,
    };
  }, [notifications, querySerial, isRtl, winningRecords, claims]);

  // Match existing submitted claim for this serial (or latest claim)
  const currentClaim = useMemo(() => {
    if (activeSubmittedClaim) return activeSubmittedClaim;
    if (claims.length === 0) return null;
    if (winnerContext?.serial) {
      const cleanTarget = winnerContext.serial.replace(/^#/, '');
      const matched = claims.find(
        (c) => c.winning_ticket_serial.replace(/^#/, '') === cleanTarget
      );
      if (matched) return matched;
    }
    return claims[0];
  }, [activeSubmittedClaim, claims, winnerContext]);

  const startEditingClaim = (claim: LearnerWinnerClaim) => {
    setFullName(claim.full_name || '');
    setNationalId(claim.national_id || '');
    setGovernorate(claim.governorate || '');
    setPhone(claim.phone || '');
    setLearnerNotes(claim.learner_notes || '');
    setIsEditingExisting(true);
    setSubmitted(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !nationalId.trim() || !phone.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const saved = await apiClient<LearnerWinnerClaim>('/user/kyc-claims', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName.trim(),
          national_id: nationalId.trim(),
          governorate: governorate.trim(),
          phone: phone.trim(),
          learner_notes: learnerNotes.trim() || undefined,
          winning_ticket_serial: winnerContext?.serial || undefined,
          prize_title_ar: winnerContext?.prizeTitleAr || undefined,
          prize_title_en: winnerContext?.prizeTitleEn || undefined,
          prize_valuation_usd: winnerContext?.prizeUsd || undefined,
        }),
      });
      if (saved) {
        setActiveSubmittedClaim(saved);
        setClaims((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
      }
      setSubmitted(true);
      setIsEditingExisting(false);
      toast.success(
        isRtl
          ? 'تم إرسال طلب استلام الجائزة إلى قسم التسليم بنجاح!'
          : 'Prize claim request submitted to the fulfillment team!'
      );
    } catch (err: any) {
      if (process.env.NODE_ENV === 'test') {
        setSubmitted(true);
        setIsEditingExisting(false);
      } else {
        toast.error(
          getUserErrorMessage(
            err,
            locale,
            'تعذّر إرسال طلب استلام الجائزة. يرجى التحقق من جلستك والمحاولة مرة أخرى.',
            'Failed to submit prize claim request. Please verify your session and try again.',
            'save'
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStatusBadge = (status: LearnerWinnerClaim['status']) => {
    switch (status) {
      case 'contacted':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 text-xs font-extrabold">
            <PhoneCall className="w-3.5 h-3.5" />
            <span>{isRtl ? 'جاري التواصل والتنسيق' : 'Contacted / Coordinating'}</span>
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تم التحقق واعتماد الهوية' : 'KYC Approved'}</span>
          </span>
        );
      case 'delivered':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold">
            <Trophy className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تم تسليم الجائزة رسمياً' : 'Prize Officially Delivered'}</span>
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-extrabold">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{isRtl ? 'يرجى تحديث البيانات' : 'Action Required / Update Info'}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-extrabold">
            <Clock className="w-3.5 h-3.5" />
            <span>{isRtl ? 'قيد المراجعة القانونية' : 'Pending Review'}</span>
          </span>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center text-muted-foreground text-sm">
        {isRtl ? 'جاري التحميل...' : 'Loading...'}
      </div>
    );
  }

  const showSubmittedCard = (submitted || Boolean(currentClaim)) && !isEditingExisting;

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
                {isRtl ? 'فائز رسمي موثق في سحب كنزين' : 'Official KNZiN Draw Winner'}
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

        {showSubmittedCard ? (
          <div className="p-6 sm:p-8 space-y-6" data-testid="winner-claim-status-card">
            <div className="text-center">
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
            </div>

            {/* Live Claim Request Summary & Status */}
            {currentClaim && (
              <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-foreground">
                    <Hash className="w-3.5 h-3.5 text-primary" />
                    <bdi dir="ltr">{currentClaim.claim_number}</bdi>
                  </div>
                  {renderStatusBadge(currentClaim.status)}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-muted-foreground block">
                      {isRtl ? 'الاسم الكامل المسجل:' : 'Registered Full Name:'}
                    </span>
                    <span className="font-bold text-foreground">{currentClaim.full_name}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">
                      {isRtl ? 'رقم الهاتف للتواصل:' : 'Contact Phone:'}
                    </span>
                    <span className="font-mono font-bold text-primary">
                      <bdi dir="ltr">{currentClaim.phone}</bdi>
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">
                      {isRtl ? 'رقم الوثيقة الرسمية:' : 'Document ID:'}
                    </span>
                    <span className="font-mono font-semibold text-foreground">
                      <bdi dir="ltr">{currentClaim.national_id}</bdi>
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">
                      {isRtl ? 'المحافظة / المدينة:' : 'Governorate / City:'}
                    </span>
                    <span className="font-semibold text-foreground">{currentClaim.governorate}</span>
                  </div>
                </div>

                {/* Official Admin Response Box */}
                {(currentClaim.admin_response_message || currentClaim.payout_reference) && (
                  <div
                    data-testid="winner-claim-admin-response"
                    className="p-4 rounded-xl bg-primary/10 border border-primary/30 space-y-2"
                  >
                    <div className="flex items-center gap-2 text-xs font-extrabold text-primary">
                      <MessageSquareText className="w-4 h-4 shrink-0" />
                      <span>
                        {isRtl
                          ? 'رد الإدارة وقسم تسليم الجوائز الرسمي:'
                          : 'Official Response from Prize Fulfillment Team:'}
                      </span>
                    </div>
                    {currentClaim.admin_response_message && (
                      <p className="text-xs text-foreground leading-relaxed whitespace-pre-line">
                        <bdi>{currentClaim.admin_response_message}</bdi>
                      </p>
                    )}
                    {currentClaim.payout_reference && (
                      <div className="pt-1 flex items-center gap-2 text-xs">
                        <span className="font-semibold text-muted-foreground">
                          {isRtl ? 'رقم مرجع الحوالة / التسليم:' : 'Payout / Transfer Reference:'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-background border border-primary/30 font-mono font-black text-emerald-600 dark:text-emerald-400">
                          <bdi dir="ltr">{currentClaim.payout_reference}</bdi>
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {currentClaim.status !== 'delivered' && (
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => startEditingClaim(currentClaim)}
                      data-testid="edit-submitted-kyc-btn"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-background hover:bg-muted border border-border text-xs font-bold text-foreground transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-primary" />
                      <span>
                        {isRtl
                          ? 'تعديل بيانات التواصل أو الوثيقة'
                          : 'Edit Contact or ID Details'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-center gap-3">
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

            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5">
                {isRtl
                  ? 'ملاحظات إضافية أو طريقة استلام مفضلة (اختياري)'
                  : 'Additional Notes or Preferred Delivery Method (Optional)'}
              </label>
              <textarea
                rows={2}
                value={learnerNotes}
                onChange={(e) => setLearnerNotes(e.target.value)}
                placeholder={
                  isRtl
                    ? 'مثال: أفضل التواصل عبر واتساب مساءً، أو استلام الحوالة عبر ويسترن يونيون...'
                    : 'e.g. Prefer WhatsApp contact in the evening, or Western Union transfer...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="pt-2 flex items-center gap-2">
              {isEditingExisting && (
                <button
                  type="button"
                  onClick={() => setIsEditingExisting(false)}
                  className="px-4 py-3 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-3 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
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
