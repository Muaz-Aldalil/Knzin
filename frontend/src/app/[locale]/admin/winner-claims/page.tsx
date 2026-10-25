'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { AdminGuard } from '@/components/admin/AdminGuard';
import {
  useSlidingTabIndicator,
  AdminSlidingPill,
  AdminAnimatedContent,
} from '@/components/admin/AdminAnimatedTabs';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import {
  useAdminWinnerClaims,
  AdminWinnerClaimRecord,
  AutomatedDrawItem,
} from '@/hooks/admin/useAdminWinnerClaims';
import { formatDate } from '@/lib/admin/format';
import {
  Trophy,
  ShieldCheck,
  MessageSquareText,
  PhoneCall,
  Copy,
  CheckCircle2,
  Clock,
  AlertCircle,
  Sparkles,
  Play,
  RefreshCw,
  Search,
  Send,
  Ticket,
  UserCheck,
  FileText,
  X,
  Loader2,
  ExternalLink,
  BellRing,
} from 'lucide-react';

export default function AdminWinnerClaimsAndAutomatedDrawsPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();

  const [activeSection, setActiveSection] = useState<'requests' | 'automated' | 'unclaimed'>('requests');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const {
    claims,
    summary,
    unclaimedWinners,
    automatedDraws,
    isLoading,
    respondToClaim,
    isResponding,
    resendKycNotification,
    isResendingKyc,
    executeAutomatedDraw,
    isExecutingAutomatedDraw,
  } = useAdminWinnerClaims(statusFilter, searchQuery);

  const { trackRef: sectionTrackRef, sliderMetrics: sectionSlider } =
    useSlidingTabIndicator<HTMLDivElement>(activeSection, isAr, [
      summary.total,
      automatedDraws.length,
      unclaimedWinners.length,
    ]);
  const { trackRef: statusTrackRef, sliderMetrics: statusSlider } =
    useSlidingTabIndicator<HTMLDivElement>(statusFilter, isAr, [activeSection]);

  // Response Modal State
  const [selectedClaim, setSelectedClaim] = useState<AdminWinnerClaimRecord | null>(null);
  const [responseStatus, setResponseStatus] = useState<
    'pending' | 'contacted' | 'approved' | 'delivered' | 'rejected'
  >('contacted');
  const [responseMessage, setResponseMessage] = useState<string>('');
  const [payoutReference, setPayoutReference] = useState<string>('');
  const [internalNotes, setInternalNotes] = useState<string>('');

  // Per-draw automated execution options
  const [drawSelectionMode, setDrawSelectionMode] = useState<
    Record<string, 'random_real' | 'admin_reserve' | 'targeted'>
  >({});
  const [drawTargetSerial, setDrawTargetSerial] = useState<Record<string, string>>({});
  const [drawRollover, setDrawRollover] = useState<Record<string, boolean>>({});
  const [busyDrawId, setBusyDrawId] = useState<string | null>(null);
  const [busyResendWinnerId, setBusyResendWinnerId] = useState<string | null>(null);

  // Auto-open claim modal if deep-linked via ?claim=<id> from Admin Notification Bell
  useEffect(() => {
    if (typeof window === 'undefined' || claims.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const claimId = params.get('claim');
    if (claimId && !selectedClaim) {
      const found = claims.find((c) => c.id === claimId);
      if (found) {
        openResponseModal(found);
      }
    }
  }, [claims]);

  const openResponseModal = (claim: AdminWinnerClaimRecord) => {
    setSelectedClaim(claim);
    setResponseStatus(claim.status === 'pending' ? 'contacted' : claim.status);
    setResponseMessage(claim.admin_response_message || '');
    setPayoutReference(claim.payout_reference || '');
    setInternalNotes(claim.admin_internal_notes || '');
  };

  const applyQuickTemplate = (
    statusType: 'contacted' | 'approved' | 'delivered' | 'rejected'
  ) => {
    setResponseStatus(statusType);
    if (statusType === 'contacted') {
      setResponseMessage(
        isAr
          ? 'مرحباً بك ومبارك فوزك في سحب كَنزين! تمت مراجعة طلبك من قبل قسم تسليم الجوائز، وسيتواصل معك موظفنا المختص عبر رقم هاتفك المسجل/واتساب خلال الساعات القادمة لتنسيق استلام جائزتك.'
          : 'Congratulations on winning the KNZiN draw! Our prize fulfillment team has reviewed your request and will contact you via phone/WhatsApp shortly to coordinate prize delivery.'
      );
    } else if (statusType === 'approved') {
      setResponseMessage(
        isAr
          ? 'تم التحقق من بيانات هويتك الرسمية (KYC) ومطابقتها بنجاح للتذكرة الفائزة. جاري الآن إصدار حوالة الجائزة المالية وسيتم تزويدك برقم المرجع فور إتمام التحويل.'
          : 'Your official identity (KYC) has been verified and approved. Your prize payout transfer is now being processed and the reference number will be shared once completed.'
      );
    } else if (statusType === 'delivered') {
      setResponseMessage(
        isAr
          ? 'مبارك لك! تم تسليم وتحويل قيمة جائزتك النقدية رسمياً بنجاح. يمكنك مراجعة رقم الحوالة المرفق أدناه. نتمنى لك دوام التوفيق والنجاح مع كَنزين!'
          : 'Congratulations! Your cash prize has been officially transferred and delivered. Please find the transfer reference attached below.'
      );
    } else if (statusType === 'rejected') {
      setResponseMessage(
        isAr
          ? 'يرجى مراجعة وتحديث بيانات طلبك: تأكد من كتابة الاسم الثلاثي الكامل ورقم البطاقة الوطنية/جواز السفر ورقم الهاتف الفعّال بشكل صحيح ومطابق للوثيقة الرسمية ثم أعد الإرسال.'
          : 'Please review and update your claim details: ensure your full legal name, National ID/Passport number, and active phone number match your official document, then resubmit.'
      );
    }
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showSuccess(isAr ? `تم نسخ ${label} بنجاح.` : `Copied ${label} to clipboard.`);
    } catch {
      showError(isAr ? 'تعذر النسخ التلقائي.' : 'Failed to copy.');
    }
  };

  const handleSubmitResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClaim) return;

    try {
      await respondToClaim({
        id: selectedClaim.id,
        status: responseStatus,
        admin_response_message: responseMessage.trim(),
        payout_reference: payoutReference.trim(),
        admin_internal_notes: internalNotes.trim(),
      });
      setSelectedClaim(null);
      showSuccess(
        isAr
          ? 'تم حفظ الرد وتحديث حالة الطلب وإرسال إشعار فوري للفائز بنجاح!'
          : 'Response saved, claim status updated, and winner notified immediately!'
      );
    } catch (err: any) {
      showError(
        err?.message || (isAr ? 'تعذر حفظ الرد على الطلب.' : 'Failed to submit response.')
      );
    }
  };

  const handleRunSingleAutomatedDraw = async (draw: AutomatedDrawItem) => {
    const mode = drawSelectionMode[draw.id] || 'random_real';
    const targetSerial = drawTargetSerial[draw.id] || '';
    const rollover = drawRollover[draw.id] !== false;

    setBusyDrawId(draw.id);
    try {
      const res = await executeAutomatedDraw({
        draw_id: draw.id,
        selection_mode: mode,
        target_ticket_serial: mode === 'targeted' ? targetSerial.trim() : undefined,
        rollover_window: rollover,
      });
      const firstWin = res.executed_draws?.[0];
      showSuccess(
        isAr
          ? `تم تنفيذ السحب الآلي بنجاح! التذكرة الفائزة: ${firstWin?.winning_ticket_serial || ''} — وتم إشعار الفائز لتعبئة نموذج الاستلام.`
          : `Automated draw executed! Winning ticket: ${firstWin?.winning_ticket_serial || ''} — Winner notified to submit KYC claim.`
      );
    } catch (err: any) {
      showError(
        err?.message || (isAr ? 'فشل تنفيذ السحب الآلي.' : 'Failed to execute automated draw.')
      );
    } finally {
      setBusyDrawId(null);
    }
  };

  const handleRunAllDueAutomatedDraws = async () => {
    setBusyDrawId('ALL_DUE');
    try {
      const res = await executeAutomatedDraw({
        execute_all_due: true,
        rollover_window: true,
      });
      showSuccess(
        isAr
          ? `تم حسم وتنفيذ (${res.executed_count}) سحوبات آلية مستحقة وإرسال إشعارات الفوز للفائزين!`
          : `Executed (${res.executed_count}) due automated draws and notified winners!`
      );
    } catch (err: any) {
      showError(
        err?.message || (isAr ? 'تعذر تنفيذ السحوبات المستحقة.' : 'Failed to execute due draws.')
      );
    } finally {
      setBusyDrawId(null);
    }
  };

  const handleResendKyc = async (winnerId: string, serial: string) => {
    setBusyResendWinnerId(winnerId);
    try {
      await resendKycNotification(winnerId);
      showSuccess(
        isAr
          ? `تم إعادة إرسال إشعار الفوز ورابط نموذج الهوية (KYC) لصاحب التذكرة ${serial}.`
          : `Resent winner notification and KYC form link to ticket holder ${serial}.`
      );
    } catch (err: any) {
      showError(
        err?.message || (isAr ? 'تعذر إعادة إرسال الإشعار.' : 'Failed to resend notification.')
      );
    } finally {
      setBusyResendWinnerId(null);
    }
  };

  const renderStatusPill = (status: AdminWinnerClaimRecord['status']) => {
    switch (status) {
      case 'contacted':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-400 text-xs font-bold">
            <PhoneCall className="w-3.5 h-3.5" />
            <span>{isAr ? 'تم التواصل / تنسيق' : 'Contacted'}</span>
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold">
            <UserCheck className="w-3.5 h-3.5" />
            <span>{isAr ? 'هوية موثقة ومعتمدة' : 'KYC Approved'}</span>
          </span>
        );
      case 'delivered':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-gold/20 text-brand-gold text-xs font-extrabold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'تم تسليم الجائزة' : 'Prize Delivered'}</span>
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-400 text-xs font-bold">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{isAr ? 'مرفوض / تحديث مطلوب' : 'Rejected / Needs Update'}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 text-xs font-bold">
            <Clock className="w-3.5 h-3.5" />
            <span>{isAr ? 'طلب جديد (قيد المراجعة)' : 'Pending Review'}</span>
          </span>
        );
    }
  };

  return (
    <AdminGuard requiredCapability={['manage_platform_settings', 'issue_kyc_approval']}>
      <div className="space-y-6" data-testid="admin-winner-claims-page">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-content-primary flex items-center gap-3">
              <Trophy className="w-7 h-7 text-brand-gold" />
              <span>
                {isAr
                  ? 'مركز طلبات الفائزين والردود والسحب الآلي المؤتمت'
                  : 'Winner Prize Claims, Responses & Automated Draw Center'}
              </span>
            </h1>
            <p className="text-sm text-content-secondary mt-1">
              {isAr
                ? 'استقبال نماذج التحقق من الهوية ورقم الهاتف التي يرسلها الفائزون، الرد المباشر عليهم، توثيق تسليم الجوائز، والتحكم بمحرك السحب الآلي المؤتمت.'
                : 'Receive winner KYC & phone claim forms, send direct responses to winners, record prize payouts, and control the automated draw engine.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/${locale}/admin/draws`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface border border-border-subtle hover:border-primary/40 text-xs font-bold text-content-primary transition-colors"
            >
              <Sparkles className="w-4 h-4 text-primary" />
              <span>{isAr ? 'لوحة السحوبات' : 'Draws Switchboard'}</span>
            </Link>
            <Link
              href={`/${locale}/admin/approvals`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface border border-border-subtle hover:border-primary/40 text-xs font-bold text-content-primary transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{isAr ? 'سجل الموافقات الرقابية' : 'Approvals Registry'}</span>
            </Link>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-4 rounded-2xl bg-surface border border-border-subtle space-y-1">
            <span className="text-xs text-content-secondary block">
              {isAr ? 'إجمالي طلبات الفائزين' : 'Total Winner Requests'}
            </span>
            <span className="text-2xl font-black font-mono text-content-primary">
              {summary.total}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1">
            <span className="text-xs font-semibold text-amber-400 block">
              {isAr ? 'بانتظار المراجعة والرد' : 'Pending Review'}
            </span>
            <span className="text-2xl font-black font-mono text-amber-400">
              {summary.pending}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 space-y-1">
            <span className="text-xs font-semibold text-blue-400 block">
              {isAr ? 'تم التواصل / معتمد' : 'Contacted & Approved'}
            </span>
            <span className="text-2xl font-black font-mono text-blue-400">
              {summary.contacted + summary.approved}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1">
            <span className="text-xs font-semibold text-emerald-400 block">
              {isAr ? 'تم تسليم الجائزة رسمياً' : 'Prizes Delivered'}
            </span>
            <span className="text-2xl font-black font-mono text-emerald-400">
              {summary.delivered}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-primary/10 border border-primary/30 space-y-1 col-span-2 sm:col-span-1">
            <span className="text-xs font-semibold text-primary block">
              {isAr ? 'بانتظار تعبئة النموذج' : 'Awaiting Winner Form'}
            </span>
            <span className="text-2xl font-black font-mono text-primary">
              {summary.unclaimed_winners_count}
            </span>
          </div>
        </div>

        {/* Main Section Switcher Tabs */}
        <div
          ref={sectionTrackRef}
          role="tablist"
          className="relative flex flex-wrap items-center gap-2 bg-surface-elevated p-1.5 rounded-2xl border border-border-subtle w-fit"
          data-testid="winner-claims-section-tabs"
        >
          <AdminSlidingPill
            sliderMetrics={sectionSlider}
            variant="primary"
            roundedClassName="rounded-xl"
            data-testid="winner-claims-section-sliding-pill"
          />
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'requests'}
            data-active-tab={activeSection === 'requests' ? 'true' : 'false'}
            onClick={() => setActiveSection('requests')}
            data-testid="tab-winner-requests"
            className={`relative z-20 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer ${
              activeSection === 'requests'
                ? sectionSlider.ready
                  ? 'bg-transparent text-white'
                  : 'bg-primary text-white shadow-xs'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>
              {isAr
                ? `1. طلبات استلام الجوائز والرد عليها (${summary.total})`
                : `1. Winner Claim Requests & Responses (${summary.total})`}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'automated'}
            data-active-tab={activeSection === 'automated' ? 'true' : 'false'}
            onClick={() => setActiveSection('automated')}
            data-testid="tab-automated-draws"
            className={`relative z-20 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer ${
              activeSection === 'automated'
                ? sectionSlider.ready
                  ? 'bg-transparent text-white'
                  : 'bg-primary text-white shadow-xs'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {isAr
                ? `2. محرك السحب الآلي المؤتمت (${automatedDraws.length})`
                : `2. Automated Draw Engine (${automatedDraws.length})`}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'unclaimed'}
            data-active-tab={activeSection === 'unclaimed' ? 'true' : 'false'}
            onClick={() => setActiveSection('unclaimed')}
            data-testid="tab-unclaimed-winners"
            className={`relative z-20 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer ${
              activeSection === 'unclaimed'
                ? sectionSlider.ready
                  ? 'bg-transparent text-white'
                  : 'bg-primary text-white shadow-xs'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <BellRing className="w-4 h-4" />
            <span>
              {isAr
                ? `3. فائزون لم يرسلوا النموذج بعد (${unclaimedWinners.length})`
                : `3. Unclaimed Winners Awaiting Form (${unclaimedWinners.length})`}
            </span>
          </button>
        </div>

        <AdminAnimatedContent
          activeKey={activeSection}
          orderedKeys={['requests', 'automated', 'unclaimed']}
          isAr={isAr}
          data-testid="winner-claims-section-animated-panel"
        >
        {/* =====================================================================
            TAB 1: WINNER PRIZE CLAIM REQUESTS & ADMIN RESPONSES
           ===================================================================== */}
        {activeSection === 'requests' && (
          <div className="space-y-4" data-testid="winner-requests-panel">
            {/* Filter & Search Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-surface p-4 rounded-2xl border border-border-subtle">
              <div
                ref={statusTrackRef}
                role="tablist"
                className="relative flex flex-wrap items-center gap-1.5"
                data-testid="winner-requests-status-tabs"
              >
                <AdminSlidingPill
                  sliderMetrics={statusSlider}
                  variant="primary"
                  roundedClassName="rounded-xl"
                  data-testid="winner-requests-status-sliding-pill"
                />
                {[
                  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
                  { id: 'pending', labelAr: 'بانتظار المراجعة', labelEn: 'Pending' },
                  { id: 'contacted', labelAr: 'تم التواصل', labelEn: 'Contacted' },
                  { id: 'approved', labelAr: 'هوية معتمدة', labelEn: 'Approved' },
                  { id: 'delivered', labelAr: 'تم التسليم', labelEn: 'Delivered' },
                  { id: 'rejected', labelAr: 'مرفوض / تحديث', labelEn: 'Rejected' },
                ].map((tab) => {
                  const isActive = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-active-tab={isActive ? 'true' : 'false'}
                      onClick={() => setStatusFilter(tab.id)}
                      className={`relative z-20 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer ${
                        isActive
                          ? statusSlider.ready
                            ? 'bg-transparent text-white'
                            : 'bg-primary text-white'
                          : 'bg-surface-elevated text-content-secondary hover:text-content-primary'
                      }`}
                    >
                      {isAr ? tab.labelAr : tab.labelEn}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-content-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isAr
                      ? 'بحث بالاسم، الهاتف، التذكرة #KNZ، الهوية...'
                      : 'Search name, phone, #KNZ ticket, ID...'
                  }
                  className="w-full ps-9 pe-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
                />
              </div>
            </div>

            {/* Claims List */}
            <AdminAnimatedContent
              activeKey={`${statusFilter}::${searchQuery}::${isLoading ? 'loading' : 'ready'}`}
              orderedKeys={['all', 'pending', 'contacted', 'approved', 'delivered', 'rejected']}
              isAr={isAr}
              data-testid="winner-requests-list-animated-panel"
            >
            {isLoading ? (
              <div className="p-12 text-center bg-surface rounded-2xl border border-border-subtle">
                <Loader2 className="w-7 h-7 animate-spin text-primary mx-auto mb-2" />
                <p className="text-xs text-content-secondary">
                  {isAr ? 'جاري تحميل طلبات الفائزين...' : 'Loading winner claim requests...'}
                </p>
              </div>
            ) : claims.length === 0 ? (
              <div className="p-12 text-center bg-surface rounded-2xl border border-border-subtle space-y-2">
                <Trophy className="w-10 h-10 text-content-muted mx-auto opacity-60" />
                <h3 className="text-sm font-bold text-content-primary">
                  {isAr
                    ? 'لا توجد طلبات استلام جوائز مطابقة حالياً'
                    : 'No matching winner prize claim requests yet'}
                </h3>
                <p className="text-xs text-content-secondary max-w-md mx-auto">
                  {isAr
                    ? 'بمجرد أن يفتح الفائز إشعار الفوز ويملأ نموذج التحقق من الهوية ورقم الهاتف في صفحة (/account/kyc)، سيظهر طلبه هنا فوراً للمراجعة والرد.'
                    : 'As soon as a winner opens their win notification and submits the KYC & phone form at (/account/kyc), their request will appear here immediately.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {claims.map((claim) => {
                  const cleanPhoneDigits = claim.phone.replace(/[^0-9]/g, '');
                  return (
                    <div
                      key={claim.id}
                      data-testid={`winner-claim-card-${claim.id}`}
                      className="p-5 rounded-2xl bg-surface border border-border-subtle hover:border-primary/40 transition-colors space-y-4 shadow-xs"
                    >
                      {/* Top Bar: Claim #, Ticket Serial, Prize Value, Status & Respond CTA */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-surface-elevated font-mono text-xs font-black text-content-primary">
                            <bdi dir="ltr">{claim.claim_number}</bdi>
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 font-mono text-xs font-black text-amber-400">
                            <Ticket className="w-3.5 h-3.5" />
                            <bdi dir="ltr">{claim.winning_ticket_serial}</bdi>
                          </span>
                          {claim.prize_valuation_usd > 0 && (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 font-mono text-xs font-black text-emerald-400">
                              <bdi dir="ltr">${claim.prize_valuation_usd.toLocaleString()} USD</bdi>
                            </span>
                          )}
                          {renderStatusPill(claim.status)}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-content-muted">
                            {formatDate(claim.created_at, locale)}
                          </span>
                          <button
                            type="button"
                            onClick={() => openResponseModal(claim)}
                            data-testid={`respond-claim-btn-${claim.id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <MessageSquareText className="w-3.5 h-3.5" />
                            <span>
                              {isAr ? 'الرد على الفائز / تحديث الحالة' : 'Respond / Update Status'}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Winner Submitted KYC & Contact Details Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3.5 rounded-xl bg-surface-elevated/60 text-xs">
                        <div>
                          <span className="text-content-muted block mb-0.5">
                            {isAr ? 'الاسم الثلاثي الكامل (بالهوية):' : 'Full Legal Name:'}
                          </span>
                          <span className="font-bold text-content-primary text-sm block">
                            {claim.full_name}
                          </span>
                          {claim.user?.email && (
                            <span className="text-[11px] text-content-secondary font-mono">
                              {claim.user.email}
                            </span>
                          )}
                        </div>

                        <div>
                          <span className="text-content-muted block mb-0.5">
                            {isAr ? 'رقم الوثيقة الرسمية / الجواز:' : 'National ID / Passport:'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-content-primary text-sm">
                              <bdi dir="ltr">{claim.national_id}</bdi>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyText(
                                  claim.national_id,
                                  isAr ? 'رقم الوثيقة' : 'Document ID'
                                )
                              }
                              className="p-1 rounded hover:bg-surface text-content-muted hover:text-primary cursor-pointer"
                              title={isAr ? 'نسخ رقم الوثيقة' : 'Copy Document ID'}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <span className="text-content-muted block mb-0.5">
                            {isAr ? 'المحافظة / المدينة:' : 'Governorate / City:'}
                          </span>
                          <span className="font-bold text-content-primary text-sm">
                            {claim.governorate}
                          </span>
                        </div>

                        <div>
                          <span className="text-content-muted block mb-0.5">
                            {isAr ? 'رقم الهاتف للتواصل المباشر:' : 'Direct Contact Phone:'}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-black text-primary text-sm">
                              <bdi dir="ltr">{claim.phone}</bdi>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyText(
                                  claim.phone,
                                  isAr ? 'رقم الهاتف' : 'Phone Number'
                                )
                              }
                              className="p-1 rounded hover:bg-surface text-content-muted hover:text-primary cursor-pointer"
                              title={isAr ? 'نسخ رقم الهاتف' : 'Copy Phone'}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            {cleanPhoneDigits && (
                              <a
                                href={`https://wa.me/${cleanPhoneDigits}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-[11px] font-bold"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Learner Notes & Existing Admin Response */}
                      {(claim.learner_notes ||
                        claim.admin_response_message ||
                        claim.payout_reference) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          {claim.learner_notes && (
                            <div className="p-3 rounded-xl bg-surface-elevated border border-border-subtle">
                              <span className="font-bold text-content-secondary block mb-1">
                                {isAr ? 'ملاحظات الفائز عند الإرسال:' : 'Winner Submission Notes:'}
                              </span>
                              <p className="text-content-primary">{claim.learner_notes}</p>
                            </div>
                          )}

                          {(claim.admin_response_message || claim.payout_reference) && (
                            <div className="p-3 rounded-xl bg-primary/10 border border-primary/30 space-y-1">
                              <span className="font-bold text-primary block">
                                {isAr
                                  ? 'آخر رد مرسل للفائز من الإدارة:'
                                  : 'Latest Admin Response Sent to Winner:'}
                              </span>
                              {claim.admin_response_message && (
                                <p className="text-content-primary whitespace-pre-line">
                                  {claim.admin_response_message}
                                </p>
                              )}
                              {claim.payout_reference && (
                                <p className="font-mono text-[11px] text-emerald-400 font-bold">
                                  {isAr ? 'مرجع الحوالة: ' : 'Payout Ref: '}
                                  <bdi dir="ltr">{claim.payout_reference}</bdi>
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            </AdminAnimatedContent>
          </div>
        )}

        {/* =====================================================================
            TAB 2: AUTOMATED DRAW ENGINE & INSTANT EXECUTION
           ===================================================================== */}
        {activeSection === 'automated' && (
          <div className="space-y-4" data-testid="automated-draws-panel">
            <div className="p-5 rounded-2xl bg-surface border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-content-primary flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <span>
                    {isAr
                      ? 'محرك السحب الآلي المؤتمت وجدولة الحسم التلقائي'
                      : 'Automated Electronic Draw Engine & Instant Execution'}
                  </span>
                </h2>
                <p className="text-xs text-content-secondary mt-1">
                  {isAr
                    ? 'يقوم النظام آلياً كل دقيقة بفحص السحوبات المؤتمتة (automated_electronic) التي انتهى وقتها، واختيار التذكرة الفائزة، ونشرها في قائمة آخر 10 فائزين، وإرسال إشعار الفوز وطلب الهوية (KYC) للفائز. كما يمكنك تشغيل أي سحب آلياً من هنا بضغطة واحدة.'
                    : 'The scheduler automatically executes expired automated_electronic draws every minute, publishes winners to Last 10 Winners, and sends WinnerKycNotification. You can also trigger any draw immediately below.'}
                </p>
              </div>

              <button
                type="button"
                disabled={isExecutingAutomatedDraw}
                onClick={() => void handleRunAllDueAutomatedDraws()}
                data-testid="run-all-due-automated-draws-btn"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                {busyDrawId === 'ALL_DUE' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>
                  {isAr
                    ? `تشغيل وحسم جميع السحوبات المستحقة (${summary.due_automated_draws_count})`
                    : `Run All Due Automated Draws (${summary.due_automated_draws_count})`}
                </span>
              </button>
            </div>

            {automatedDraws.length === 0 ? (
              <div className="p-10 text-center bg-surface rounded-2xl border border-border-subtle text-xs text-content-secondary">
                {isAr
                  ? 'لا توجد سحوبات نشطة أو مجدولة حالياً.'
                  : 'No active or scheduled draws found.'}
              </div>
            ) : (
              <div className="space-y-4">
                {automatedDraws.map((draw) => {
                  const selectedMode = drawSelectionMode[draw.id] || 'random_real';
                  const targetSerial = drawTargetSerial[draw.id] || '';
                  const rollover = drawRollover[draw.id] !== false;
                  const isThisBusy = busyDrawId === draw.id && isExecutingAutomatedDraw;

                  return (
                    <div
                      key={draw.id}
                      data-testid={`automated-draw-card-${draw.id}`}
                      className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-content-primary text-sm">
                              {isAr ? draw.title_ar : draw.title_en}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-primary/15 text-primary text-[11px] font-bold uppercase">
                              {draw.tier}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-surface-elevated text-content-secondary text-[11px] font-mono">
                              {draw.execution_type}
                            </span>
                            {draw.prize_valuation_usd > 0 && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[11px] font-mono font-bold">
                                <bdi dir="ltr">${draw.prize_valuation_usd.toLocaleString()} USD</bdi>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-content-secondary mt-1">
                            {isAr ? 'موعد الحسم: ' : 'Countdown Ends: '}
                            <span className="font-mono font-semibold text-content-primary">
                              {formatDate(draw.ends_at, locale)}
                            </span>
                            {' • '}
                            {isAr
                              ? `تذاكر المتدربين المؤهلة: ${draw.real_learner_tickets_count} | تذاكر الاحتياط الإداري: ${draw.admin_reserve_tickets_count}`
                              : `Real Learner Tickets: ${draw.real_learner_tickets_count} | Admin Reserve: ${draw.admin_reserve_tickets_count}`}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${
                              draw.is_due
                                ? 'bg-amber-500/20 text-amber-400'
                                : 'bg-emerald-500/15 text-emerald-400'
                            }`}
                          >
                            {draw.is_due
                              ? isAr
                                ? 'مستحق للحسم الآلي الآن'
                                : 'Due for Resolution Now'
                              : isAr
                                ? 'العداد التنازلي نشط'
                                : 'Countdown Running'}
                          </span>
                        </div>
                      </div>

                      {/* Automated Selection Mode & 1-Click Trigger */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                        <div>
                          <label className="block text-xs font-bold text-content-secondary mb-1">
                            {isAr
                              ? 'آلية اختيار التذكرة الفائزة:'
                              : 'Winning Ticket Selection Strategy:'}
                          </label>
                          <select
                            value={selectedMode}
                            onChange={(e) =>
                              setDrawSelectionMode((prev) => ({
                                ...prev,
                                [draw.id]: e.target.value as any,
                              }))
                            }
                            className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-xs text-content-primary"
                          >
                            <option value="random_real">
                              {isAr
                                ? 'عشوائي آلي من تذاكر المتدربين (Auto Random Learner)'
                                : 'Auto Random Real Learner Ticket'}
                            </option>
                            <option value="admin_reserve">
                              {isAr
                                ? 'عشوائي آلي من المخزون الإداري (#KNZ-ADM)'
                                : 'Auto Random Admin Reserve (#KNZ-ADM)'}
                            </option>
                            <option value="targeted">
                              {isAr
                                ? 'تحديد رقم تذكرة معين (Targeted Serial)'
                                : 'Specific Ticket Serial (Targeted)'}
                            </option>
                          </select>
                        </div>

                        {selectedMode === 'targeted' ? (
                          <div>
                            <label className="block text-xs font-bold text-content-secondary mb-1">
                              {isAr ? 'رقم التذكرة المستهدفة (#KNZ):' : 'Target Ticket Serial (#KNZ):'}
                            </label>
                            <input
                              type="text"
                              value={targetSerial}
                              onChange={(e) =>
                                setDrawTargetSerial((prev) => ({
                                  ...prev,
                                  [draw.id]: e.target.value,
                                }))
                              }
                              placeholder="#KNZ-26-..."
                              dir="ltr"
                              className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-xs font-mono text-content-primary"
                            />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 pb-2">
                            <input
                              type="checkbox"
                              id={`rollover-${draw.id}`}
                              checked={rollover}
                              onChange={(e) =>
                                setDrawRollover((prev) => ({
                                  ...prev,
                                  [draw.id]: e.target.checked,
                                }))
                              }
                              className="w-4 h-4 rounded text-primary"
                            />
                            <label
                              htmlFor={`rollover-${draw.id}`}
                              className="text-xs font-semibold text-content-primary cursor-pointer"
                            >
                              {isAr
                                ? 'تجديد العداد تلقائياً للدورة القادمة بعد الحسم'
                                : 'Auto-rollover countdown window to next cycle'}
                            </label>
                          </div>
                        )}

                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={isThisBusy}
                            onClick={() => void handleRunSingleAutomatedDraw(draw)}
                            data-testid={`execute-auto-draw-btn-${draw.id}`}
                            className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isThisBusy ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Play className="w-4 h-4" />
                            )}
                            <span>
                              {isAr
                                ? 'تنفيذ السحب الآلي وإشعار الفائز الآن'
                                : 'Run Automated Draw & Notify Winner'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* =====================================================================
            TAB 3: UNCLAIMED WINNERS AWAITING KYC FORM
           ===================================================================== */}
        {activeSection === 'unclaimed' && (
          <div className="space-y-4" data-testid="unclaimed-winners-panel">
            <div className="p-4 rounded-2xl bg-surface border border-border-subtle">
              <h2 className="text-sm font-bold text-content-primary">
                {isAr
                  ? 'الفائزون الذين تم إشعارهم ولم يرسلوا نموذج استلام الجائزة (KYC) بعد'
                  : 'Notified Winners Who Have Not Submitted the KYC Claim Form Yet'}
              </h2>
              <p className="text-xs text-content-secondary mt-0.5">
                {isAr
                  ? 'يمكنك إعادة إرسال إشعار الفوز ورابط تعبئة بيانات الهوية والهاتف لأي فائز بضغطة واحدة.'
                  : 'You can resend the win notification and KYC claim form link to any winner with 1 click.'}
              </p>
            </div>

            {unclaimedWinners.length === 0 ? (
              <div className="p-10 text-center bg-surface rounded-2xl border border-border-subtle text-xs text-content-secondary">
                {isAr
                  ? 'جميع الفائزين المسجلين قاموا بإرسال نموذج التحقق من الهوية أو لا يوجد فائزون بانتظار الإرسال.'
                  : 'All notified learner winners have submitted their KYC claim forms.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {unclaimedWinners.map((w) => (
                  <div
                    key={w.winner_id}
                    className="p-4 rounded-2xl bg-surface border border-border-subtle flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 font-mono text-xs font-black text-amber-400">
                          <Ticket className="w-3.5 h-3.5" />
                          <bdi dir="ltr">{w.winning_ticket_serial}</bdi>
                        </span>
                        {w.prize_valuation_usd > 0 && (
                          <span className="font-mono text-xs font-black text-emerald-400">
                            <bdi dir="ltr">${w.prize_valuation_usd.toLocaleString()} USD</bdi>
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-content-primary">
                        {w.user_display_name}
                      </p>
                      <p className="text-xs font-mono text-content-secondary">{w.user_email}</p>
                    </div>

                    <div className="pt-2 border-t border-border-subtle flex items-center justify-between gap-2">
                      <span className="text-[11px] text-content-muted">
                        {formatDate(w.drawn_at, locale)}
                      </span>
                      <button
                        type="button"
                        disabled={busyResendWinnerId === w.winner_id && isResendingKyc}
                        onClick={() =>
                          void handleResendKyc(w.winner_id, w.winning_ticket_serial)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-primary hover:text-white border border-border-subtle text-xs font-bold text-content-primary transition-colors cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            busyResendWinnerId === w.winner_id && isResendingKyc
                              ? 'animate-spin'
                              : ''
                          }`}
                        />
                        <span>
                          {isAr ? 'إعادة إرسال إشعار الفوز' : 'Resend Win Notification'}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </AdminAnimatedContent>

        {/* =====================================================================
            MODAL: RESPOND TO WINNER PRIZE CLAIM & UPDATE STATUS
           ===================================================================== */}
        {selectedClaim && (
          <div
            role="dialog"
            aria-modal="true"
            data-testid="winner-claim-response-modal"
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setSelectedClaim(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-2xl bg-surface border border-border-subtle shadow-2xl overflow-hidden my-8"
            >
              <div className="p-5 border-b border-border-subtle flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-content-primary flex items-center gap-2">
                    <MessageSquareText className="w-5 h-5 text-primary" />
                    <span>
                      {isAr
                        ? `الرد على طلب الفائز (${selectedClaim.full_name})`
                        : `Respond to Winner Claim (${selectedClaim.full_name})`}
                    </span>
                  </h3>
                  <p className="text-xs text-content-secondary font-mono mt-0.5">
                    <bdi dir="ltr">
                      {selectedClaim.claim_number} • {selectedClaim.winning_ticket_serial} •{' '}
                      {selectedClaim.phone}
                    </bdi>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedClaim(null)}
                  className="p-1.5 rounded-lg text-content-muted hover:text-content-primary cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitResponse} className="p-5 space-y-4">
                {/* 1-Click Quick Response Templates */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-content-secondary">
                    {isAr
                      ? 'قوالب الرد السريع وتحديث الحالة بضغطة واحدة:'
                      : '1-Click Quick Response & Status Templates:'}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => applyQuickTemplate('contacted')}
                      className="px-3 py-1.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-blue-400 text-xs font-bold cursor-pointer"
                    >
                      {isAr ? '📞 جاري التواصل معك' : '📞 Coordinating Delivery'}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyQuickTemplate('approved')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-xs font-bold cursor-pointer"
                    >
                      {isAr ? '✅ اعتماد الهوية (KYC)' : '✅ Approve KYC'}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyQuickTemplate('delivered')}
                      className="px-3 py-1.5 rounded-xl bg-brand-gold/20 hover:bg-brand-gold/30 text-brand-gold text-xs font-bold cursor-pointer"
                    >
                      {isAr ? '🎉 تأكيد تسليم الجائزة' : '🎉 Confirm Prize Delivered'}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyQuickTemplate('rejected')}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-xs font-bold cursor-pointer"
                    >
                      {isAr ? '⚠️ طلب تصحيح البيانات' : '⚠️ Request Data Update'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-content-primary mb-1">
                      {isAr ? 'حالة طلب استلام الجائزة:' : 'Claim Decision Status:'}
                    </label>
                    <select
                      value={responseStatus}
                      onChange={(e) => setResponseStatus(e.target.value as any)}
                      data-testid="select-claim-response-status"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-xs font-bold text-content-primary"
                    >
                      <option value="pending">
                        {isAr ? 'قيد المراجعة (Pending)' : 'Pending Review'}
                      </option>
                      <option value="contacted">
                        {isAr ? 'تم التواصل / جاري التنسيق (Contacted)' : 'Contacted / Coordinating'}
                      </option>
                      <option value="approved">
                        {isAr ? 'تم توثيق واعتماد الهوية (KYC Approved)' : 'KYC Approved'}
                      </option>
                      <option value="delivered">
                        {isAr ? 'تم تسليم الجائزة رسمياً (Prize Delivered)' : 'Prize Officially Delivered'}
                      </option>
                      <option value="rejected">
                        {isAr ? 'يرجى تحديث البيانات / مرفوض (Rejected)' : 'Action Required / Rejected'}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-content-primary mb-1">
                      {isAr
                        ? 'رقم مرجع الحوالة / إيصال التسليم (اختياري):'
                        : 'Transfer / Payout Reference # (Optional):'}
                    </label>
                    <input
                      type="text"
                      value={payoutReference}
                      onChange={(e) => setPayoutReference(e.target.value)}
                      placeholder="e.g. WU-94820194 or TRX-2026..."
                      dir="ltr"
                      data-testid="input-claim-payout-reference"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-xs font-mono text-content-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-content-primary mb-1">
                    {isAr
                      ? 'رسالة الرد الموجهة للفائز (تصله في الإشعارات وتظهر في صفحته):'
                      : 'Official Response Message to Winner (Sent via Notification & KYC Page):'}
                  </label>
                  <textarea
                    rows={4}
                    value={responseMessage}
                    onChange={(e) => setResponseMessage(e.target.value)}
                    placeholder={
                      isAr
                        ? 'اكتب رد الإدارة أو تعليمات استلام الجائزة التي ستظهر للفائز...'
                        : 'Write the official response or delivery instructions visible to the winner...'
                    }
                    data-testid="textarea-claim-response-message"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-content-secondary mb-1">
                    {isAr
                      ? 'ملاحظات إدارية داخلية (لا تظهر للفائز - اختياري):'
                      : 'Internal Admin Audit Notes (Private - Optional):'}
                  </label>
                  <input
                    type="text"
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    placeholder={
                      isAr
                        ? 'ملاحظات خاصة بفريق التدقيق والمحاسبة...'
                        : 'Private notes for audit/finance team...'
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-xs text-content-primary"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => setSelectedClaim(null)}
                    className="px-4 py-2 rounded-xl border border-border-subtle text-xs font-bold text-content-secondary hover:text-content-primary cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={isResponding}
                    data-testid="submit-claim-response-btn"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isResponding ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>
                      {isAr
                        ? 'حفظ الرد وإشعار الفائز فوراً'
                        : 'Save Response & Notify Winner Now'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminGuard>
  );
}
