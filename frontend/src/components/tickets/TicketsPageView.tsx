'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import {
  Ticket,
  Clock,
  CheckCircle2,
  Copy,
  Check,
  Sparkles,
  Loader2,
  AlertCircle,
  ShieldCheck,
  ArrowUpRight,
  Gift,
  Search,
  Wallet,
  ArrowRight,
  Trophy,
  BadgeDollarSign,
} from 'lucide-react';
import {
  useLearnerTickets,
  TicketItem,
  PromotionalAwardItem,
  WalletPayoutItem,
} from '@/hooks/useLearnerTickets';
import { PayoutRequestModal } from '@/components/affiliate/PayoutRequestModal';

export function TicketsPageView() {
  const locale = useLocale();
  const isRtl = locale === 'ar';

  const {
    totalTickets,
    activeDraws,
    tickets,
    wallet,
    isEmpty,
    isLoading,
    isError,
    isUnauthenticated,
    getTimeRemainingMs,
    refetch,
  } = useLearnerTickets({ enableCountdown: true });

  const [copiedSerial, setCopiedSerial] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);

  const hasToken = typeof window !== 'undefined' ? !!localStorage.getItem('knzin_auth_token') : false;

  const handleCopySerial = (serial: string) => {
    navigator.clipboard.writeText(serial);
    setCopiedSerial(serial);
    setTimeout(() => {
      setCopiedSerial(null);
    }, 2000);
  };

  const formatCountdown = (ms: number): string => {
    if (ms <= 0) return isRtl ? 'مغلق' : 'Closed';
    const totalSecs = Math.floor(ms / 1000);
    const hours = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return isRtl ? `${days} يوم` : `${days}d`;
    }

    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const renderPayoutStatusLabel = (status: WalletPayoutItem['status']) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
            <span>{isRtl ? 'تم التحويل والتسوية' : 'Settled & Transferred'}</span>
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold text-rose-400">
            <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
            <span>{isRtl ? 'مرفوض (أُعيد الرصيد للمحفظة)' : 'Rejected (Balance Restored)'}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
            <span>{isRtl ? 'قيد المراجعة والتنسيق مع الإدارة' : 'Pending Admin Review & Transfer'}</span>
          </span>
        );
    }
  };

  // State 1: Unauthenticated
  if (!hasToken || isUnauthenticated) {
    return (
      <div className="max-w-2xl mx-auto my-16 p-8 rounded-3xl bg-surface border border-border-subtle text-center shadow-sm">
        <div className="flex items-center justify-center mx-auto mb-4">
          <Wallet className="w-10 h-10 text-emerald-400" />
        </div>
        <h2 className="text-xl font-bold text-content-primary">
          {isRtl
            ? 'سجّل الدخول لعرض محفظتك النقدية وتذاكر السحب'
            : 'Sign In to View Your Cash Wallet & Raffle Tickets'}
        </h2>
        <p className="mt-2 text-sm text-content-secondary max-w-md mx-auto">
          {isRtl
            ? 'جوائزك النقدية وتذاكر السحب الترويجية مرتبطة بحسابك. سجّل الدخول لعرض رصيد محفظتك وطلب سحب أرباحك وجوائزك.'
            : 'Your cash prizes and complimentary sweepstakes tickets are linked to your account. Sign in to view your wallet balance and request withdrawals.'}
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/auth/login?redirect=/tickets"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-all shadow-xs"
          >
            <span>{isRtl ? 'تسجيل الدخول' : 'Sign In'}</span>
          </Link>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-secondary text-sm font-semibold transition-colors border border-border-subtle"
          >
            {isRtl ? 'تصفح الدورات' : 'Browse Courses'}
          </Link>
        </div>
      </div>
    );
  }

  // Filtered tickets
  const filteredTickets = tickets.filter((t) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      t.serial_number.toLowerCase().includes(term) ||
      (t.originating_order_number && t.originating_order_number.toLowerCase().includes(term))
    );
  });

  const canRequestWithdrawal =
    wallet.available_cents > 0 && wallet.available_cents >= wallet.minimum_payout_cents;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="mb-2">
            <ol className="flex items-center gap-2 text-xs text-content-muted">
              <li>
                <Link href="/" className="hover:text-primary transition-colors">
                  {isRtl ? 'الرئيسية' : 'Home'}
                </Link>
              </li>
              <li>•</li>
              <li className="text-content-primary font-semibold">
                {isRtl
                  ? 'محفظتي النقدية ودفتر تذاكر السحب'
                  : 'My Cash Wallet & Promotional Ticket Ledger'}
              </li>
            </ol>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight flex items-center gap-3">
            <Wallet className="w-7 h-7 text-emerald-400 shrink-0" />
            <span>
              {isRtl
                ? 'محفظتي النقدية ودفتر تذاكر السحب الترويجية'
                : 'My Cash Wallet & Promotional Ticket Ledger'}
            </span>
          </h1>
          <p className="mt-1 text-sm text-content-secondary font-medium">
            {isRtl
              ? 'استعرض رصيد جوائزك ومكافآتك النقدية واطلب سحبها بالتنسيق مع الإدارة، وتابع تذاكر السحب المرفقة مع دوراتك.'
              : 'View your cash prizes and wallet balance, request withdrawals through Admin coordination, and track your promotional draw tickets.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/raffle"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-bold hover:bg-accent/90 transition-colors shadow-xs"
          >
            <Gift className="w-4 h-4" />
            <span>{isRtl ? 'ساحة السحوبات المباشرة' : 'Live Draws Arena'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-secondary text-xs font-semibold transition-colors border border-border-subtle"
          >
            {isRtl ? 'لوحة تدريبي' : 'My Hub'}
          </Link>
        </div>
      </div>

      {/* =========================================================================
          SECTION 1 (#wallet): MY CASH WALLET & PRIZES (محفظتي النقدية والجوائز)
         ========================================================================= */}
      <section
        id="wallet"
        data-testid="learner-cash-wallet-section"
        className="p-6 sm:p-8 rounded-3xl bg-surface border border-border-subtle shadow-xs space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border-subtle pb-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-extrabold">
              <BadgeDollarSign className="w-4 h-4" />
              <span>{isRtl ? 'محفظتي النقدية والجوائز' : 'My Cash Wallet & Prizes'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-content-primary">
              {isRtl
                ? 'رصيد الجوائز والمكافآت النقدية وطلبات السحب'
                : 'Cash Prizes Balance & Withdrawal Requests'}
            </h2>
            <p className="text-xs text-content-secondary max-w-2xl leading-relaxed">
              {isRtl
                ? 'تُضاف الجوائز والمكافآت النقدية مباشرة إلى محفظتك هنا. لسحب رصيدك، اضغط على زر طلب السحب لإبلاغ الإدارة بالمبلغ المطلوب وبيانات التواصل ليتم إرسال أموالك عبر القنوات الموثوقة.'
                : 'Cash prizes and promotional awards land directly in your wallet here. Click Request Cash Withdrawal to notify the Admin of your desired withdrawal amount and contact details for payout through trusted channels.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsPayoutModalOpen(true)}
              data-testid="open-wallet-withdrawal-modal-btn"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold transition-all shadow-xs cursor-pointer active:scale-[0.98]"
            >
              <Wallet className="w-4 h-4" />
              <span>
                {isRtl
                  ? 'طلب سحب الرصيد النقدي والتواصل مع الإدارة'
                  : 'Request Cash Withdrawal & Contact Admin'}
              </span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </button>
            <Link
              href="/affiliate"
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-secondary text-xs font-bold transition-colors border border-border-subtle"
            >
              <span>{isRtl ? 'بوابة الشركاء والسجل المالي' : 'Partner Portal & Full Ledger'}</span>
            </Link>
          </div>
        </div>

        {/* Wallet Balance KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Available Cash Balance */}
          <div className="p-5 rounded-2xl bg-surface-secondary/70 border border-emerald-500/30 flex items-center justify-between">
            <div>
              <span className="text-xs text-content-secondary font-semibold block">
                {isRtl ? 'الرصيد النقدي المتاح للسحب' : 'Available Cash Balance'}
              </span>
              <span
                data-testid="wallet-available-balance"
                className="text-3xl font-black text-emerald-400 font-mono tabular-nums mt-1 block"
              >
                <bdi dir="ltr">{wallet.available_formatted} USD</bdi>
              </span>
              <span className="text-[11px] text-content-muted block mt-1">
                {canRequestWithdrawal
                  ? isRtl
                    ? 'متاح لطلب السحب والتنسيق مع الإدارة فوراً'
                    : 'Ready for Admin-coordinated withdrawal'
                  : isRtl
                    ? 'يظهر هنا رصيد الجوائز والمكافآت النقدية المتاحة'
                    : 'Available cash prizes and rewards appear here'}
              </span>
            </div>
            <Wallet className="w-8 h-8 text-emerald-400 shrink-0" />
          </div>

          {/* Lifetime Prizes & Earnings */}
          <div className="p-5 rounded-2xl bg-surface-secondary/50 border border-border-subtle flex items-center justify-between">
            <div>
              <span className="text-xs text-content-secondary font-semibold block">
                {isRtl ? 'إجمالي الجوائز والأرباح المكتسبة' : 'Total Prizes & Earnings'}
              </span>
              <span className="text-2xl font-black text-content-primary font-mono tabular-nums mt-1 block">
                <bdi dir="ltr">{wallet.lifetime_earned_formatted} USD</bdi>
              </span>
              <span className="text-[11px] text-content-muted block mt-1">
                {isRtl
                  ? `${wallet.promotional_awards.length} مكافأة / جائزة نقدية ممنوحة`
                  : `${wallet.promotional_awards.length} promotional cash award(s) granted`}
              </span>
            </div>
            <Trophy className="w-7 h-7 text-brand-gold shrink-0" />
          </div>

          {/* Total Withdrawn */}
          <div className="p-5 rounded-2xl bg-surface-secondary/50 border border-border-subtle flex items-center justify-between">
            <div>
              <span className="text-xs text-content-secondary font-semibold block">
                {isRtl ? 'إجمالي المبالغ المسحوبة' : 'Total Withdrawn'}
              </span>
              <span className="text-2xl font-black text-content-primary font-mono tabular-nums mt-1 block">
                <bdi dir="ltr">{wallet.total_withdrawn_formatted} USD</bdi>
              </span>
              <span className="text-[11px] text-content-muted block mt-1">
                {isRtl
                  ? 'طلبات السحب المسواة أو قيد التحويل'
                  : 'Completed or active withdrawal requests'}
              </span>
            </div>
            <CheckCircle2 className="w-7 h-7 text-primary shrink-0" />
          </div>
        </div>

        {/* Granted Promotional Cash Prizes List */}
        {wallet.promotional_awards.length > 0 && (
          <div className="space-y-3" data-testid="wallet-promotional-awards-list">
            <h3 className="text-sm font-bold text-content-primary flex items-center gap-2">
              <Gift className="w-4 h-4 text-brand-gold" />
              <span>
                {isRtl
                  ? 'سجل الجوائز والمكافآت النقدية الممنوحة لحسابك'
                  : 'Granted Cash Prizes & Promotional Awards'}
              </span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {wallet.promotional_awards.map((award: PromotionalAwardItem) => (
                <div
                  key={award.id}
                  data-testid={`promotional-award-card-${award.id}`}
                  className="p-4 rounded-2xl bg-surface-secondary/60 border border-border-subtle flex items-start justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-content-primary">
                        🎁 {award.award_title}
                      </span>
                      <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] font-bold text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'مضافة إلى المحفظة' : 'Credited to Wallet'}</span>
                      </span>
                    </div>
                    {(award.award_details || award.reason) && (
                      <p className="text-xs text-content-secondary line-clamp-2">
                        {award.award_details || award.reason}
                      </p>
                    )}
                    {award.created_at && (
                      <span className="text-[11px] text-content-muted font-mono block">
                        {new Date(award.created_at).toLocaleDateString(isRtl ? 'ar' : 'en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    )}
                  </div>
                  <div className="text-end shrink-0">
                    <span className="font-mono text-base font-black text-emerald-400 block">
                      <bdi dir="ltr">+{award.valuation_formatted} USD</bdi>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Withdrawal Requests History */}
        {wallet.recent_payouts.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-border-subtle" data-testid="wallet-recent-payouts-list">
            <h3 className="text-sm font-bold text-content-primary">
              {isRtl
                ? 'طلبات سحب الرصيد النقدي ومراجعات الإدارة'
                : 'Your Cash Withdrawal Requests & Admin Status'}
            </h3>
            <div className="space-y-2">
              {wallet.recent_payouts.map((payout: WalletPayoutItem) => (
                <div
                  key={payout.payout_number}
                  className="p-3.5 rounded-2xl bg-surface-secondary/50 border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono font-bold text-content-primary">
                      <bdi dir="ltr">{payout.payout_number}</bdi>
                    </span>
                    <span className="font-mono font-black text-emerald-400">
                      <bdi dir="ltr">{payout.amount_formatted} USD</bdi>
                    </span>
                    <span className="text-content-secondary capitalize">
                      ({payout.payout_method.replace('_', ' ')})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {renderPayoutStatusLabel(payout.status)}
                    {payout.admin_reference_number && (
                      <span className="font-mono text-[11px] text-content-muted">
                        {isRtl ? 'المرجع: ' : 'Ref: '}
                        <bdi dir="ltr">{payout.admin_reference_number}</bdi>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* =========================================================================
          SECTION 2: PROMOTIONAL DRAW TICKETS (دفتر تذاكر السحب الترويجية)
         ========================================================================= */}
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <Ticket className="w-6 h-6 text-brand-gold shrink-0" />
          <h2 className="text-xl font-extrabold text-content-primary">
            {isRtl ? 'دفتر تذاكر السحب الترويجية' : 'Promotional Draw Tickets'}
          </h2>
        </div>

        {/* Stat Cards Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Tickets */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-xs text-content-muted font-medium block">
                {isRtl ? 'إجمالي التذاكر النشطة' : 'Active Tickets'}
              </span>
              <span className="text-3xl font-black text-content-primary font-mono tabular-nums mt-1 block">
                {totalTickets}
              </span>
              <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] text-emerald-400 font-semibold mt-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>{isRtl ? 'مؤهلة لجميع السحوبات' : 'Eligible for all tiers'}</span>
              </span>
            </div>
            <div className="flex items-center justify-center shrink-0">
              <Ticket className="w-7 h-7 text-brand-gold" />
            </div>
          </div>

          {/* Daily Draw ($6,000) */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-content-secondary">
              <span>{isRtl ? 'السحب اليومي ($6,000)' : 'Daily Draw ($6,000)'}</span>
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <span className="font-mono text-2xl font-black text-content-primary tabular-nums mt-2 block">
              {activeDraws?.daily ? formatCountdown(getTimeRemainingMs(activeDraws.daily.ends_at)) : (isRtl ? 'نشط' : 'Active')}
            </span>
            <span className="text-[11px] text-content-muted block mt-1">
              {isRtl ? '$6,000 نقداً — يُقام كل 24 ساعة' : '$6,000 USD Cash — Every 24h'}
            </span>
          </div>

          {/* Weekly Draw ($30,000) */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-content-secondary">
              <span>{isRtl ? 'السحب الأسبوعي ($30,000)' : 'Weekly Draw ($30,000)'}</span>
              <Clock className="w-3.5 h-3.5 text-primary" />
            </div>
            <span className="font-mono text-2xl font-black text-content-primary tabular-nums mt-2 block">
              {activeDraws?.weekly ? formatCountdown(getTimeRemainingMs(activeDraws.weekly.ends_at)) : (isRtl ? 'نشط' : 'Active')}
            </span>
            <span className="text-[11px] text-content-muted block mt-1">
              {isRtl ? '$30,000 نقداً — يُقام كل أسبوع' : '$30,000 USD Cash — Weekly'}
            </span>
          </div>

          {/* Monthly Grand Prize ($100,000) */}
          <div className="p-5 rounded-2xl bg-surface border border-border-subtle shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-content-secondary">
              <span>{isRtl ? 'السحب الشهري ($100,000)' : 'Monthly Draw ($100,000)'}</span>
              <Sparkles className="w-3.5 h-3.5 text-brand-gold" />
            </div>
            <span className="font-mono text-2xl font-black text-content-primary tabular-nums mt-2 block">
              {activeDraws?.monthly ? formatCountdown(getTimeRemainingMs(activeDraws.monthly.ends_at)) : (isRtl ? 'نشط' : 'Active')}
            </span>
            <span className="text-[11px] text-content-muted block mt-1">
              {isRtl ? 'الجائزة النقدية الكبرى — $100,000 USD' : 'Grand Cash Prize — $100,000 USD'}
            </span>
          </div>
        </div>

        {/* Main Tickets Content Area */}
        <div className="space-y-4">
          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-surface border border-border-subtle">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-content-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isRtl ? 'بحث برقم التذكرة أو رقم الطلب...' : 'Search by serial or order #...'}
                className="w-full ps-10 pe-4 py-2 rounded-xl border border-border-subtle bg-input-bg text-content-primary text-xs focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            <div className="text-xs text-content-secondary font-medium self-end sm:self-auto tabular-nums">
              <span>{filteredTickets.length} {isRtl ? 'تذكرة معروضة' : 'tickets displayed'}</span>
            </div>
          </div>

          {/* Tickets Grid / List */}
          {isLoading ? (
            <div className="min-h-[300px] flex flex-col items-center justify-center p-12 text-slate-500 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm font-semibold">{isRtl ? 'جاري جلب بيانات محفظتك وتذاكرك...' : 'Loading your wallet and tickets...'}</p>
            </div>
          ) : isError ? (
            <div className="p-8 rounded-2xl bg-surface border border-border-subtle text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
              <h3 className="font-bold text-base text-content-primary">
                {isRtl ? 'تعذر جلب التذاكر' : 'Failed to Load Tickets'}
              </h3>
              <button
                type="button"
                onClick={() => refetch()}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors"
              >
                {isRtl ? 'إعادة المحاولة' : 'Retry'}
              </button>
            </div>
          ) : isEmpty ? (
            <div className="p-12 rounded-3xl bg-surface border border-dashed border-border-subtle text-center space-y-4">
              <div className="flex items-center justify-center mx-auto">
                <Ticket className="w-12 h-12 text-brand-gold" />
              </div>
              <h3 className="text-lg font-bold text-content-primary">
                {isRtl ? 'لا توجد لديك تذاكر سحب حتى الآن' : 'No Draw Tickets Yet'}
              </h3>
              <p className="text-sm text-content-secondary max-w-md mx-auto leading-relaxed">
                {isRtl
                  ? 'تحصل على تذكرة سحب مرفقة مع كل جزء تدريبي تشتريه ($2.00)، أو 6 تذاكر مرفقة عند شراء الباقة الكاملة ($10.00 بدلاً من $12.00)، أو تذكرة مكافأة دعوة عن كل 5 أصدقاء مسجلين.'
                  : 'Receive 1 included draw ticket per $2.00 part, 6 included tickets per $10.00 bundle, or 1 invite bonus ticket per 5 verified friend signups.'}
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-all shadow-xs"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isRtl ? 'تصفح الدورات وابدأ الآن' : 'Browse Courses & Get Tickets'}</span>
              </Link>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-8 rounded-2xl bg-surface border border-border-subtle text-center text-xs text-content-muted">
              {isRtl ? 'لم يتم العثور على تذاكر تطابق بحثك.' : 'No tickets match your search query.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTickets.map((ticket: TicketItem) => {
                const isInviteBonus = ticket.source_type === 'referral_signup_bonus' || !ticket.originating_order_number;
                return (
                  <div
                    key={ticket.id}
                    className="p-4 rounded-2xl bg-surface border border-border-subtle hover:border-border transition-all shadow-2xs space-y-3"
                  >
                    {/* Serial Bar */}
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-subtle">
                      <div className="flex items-center gap-1.5 font-mono text-sm font-black text-content-primary tracking-wider tabular-nums">
                        <Ticket className="w-4 h-4 text-brand-gold" />
                        <span>{ticket.serial_number}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopySerial(ticket.serial_number)}
                        className="p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary transition-colors cursor-pointer"
                        title={isRtl ? 'نسخ رقم التذكرة' : 'Copy serial'}
                      >
                        {copiedSerial === ticket.serial_number ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Metadata & Borderless Inline Source Type (Law 1: NO-TEXT-BADGES) */}
                    <div className="space-y-1.5 text-xs text-content-secondary">
                      <div className="flex justify-between items-center">
                        <span className="text-content-muted">{isRtl ? 'مصدر التذكرة:' : 'Source:'}</span>
                        <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 font-bold text-primary">
                          {isInviteBonus
                            ? (isRtl ? 'مكافأة دعوة (5 مسجلين)' : 'Invite Bonus (5 Signups)')
                            : (isRtl ? 'تذكرة مرفقة مع مساق' : 'Included with Course')}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-content-muted">{isRtl ? 'تاريخ الإصدار:' : 'Issued:'}</span>
                        <span className="tabular-nums font-mono">
                          {new Date(ticket.issued_at).toLocaleDateString(isRtl ? 'ar' : 'en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      {ticket.originating_order_number && (
                        <div className="flex justify-between">
                          <span className="text-content-muted">{isRtl ? 'الطلب المرجعي:' : 'Order Ref:'}</span>
                          <Link
                            href={`/orders/${ticket.originating_order_number}`}
                            className="font-mono text-primary hover:underline tabular-nums"
                          >
                            {ticket.originating_order_number}
                          </Link>
                        </div>
                      )}
                    </div>

                    {/* Eligibility Inline Statuses (Borderless per Law 1) */}
                    <div className="pt-2 border-t border-border-subtle">
                      <span className="text-[10px] text-content-muted font-semibold block mb-1.5">
                        {isRtl ? 'حالة الأهلية للسحوبات المباشرة:' : 'Draws Eligibility:'}
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] font-bold text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isRtl ? 'يومي ($6k)' : 'Daily ($6k)'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] font-bold text-primary">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isRtl ? 'أسبوعي ($30k)' : 'Weekly ($30k)'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] font-bold text-brand-gold">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{isRtl ? 'شهري ($100k)' : 'Monthly ($100k)'}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Universal Verification Notice */}
      <div className="p-4 rounded-2xl bg-surface-secondary/70 flex items-start gap-3 text-xs text-content-muted leading-relaxed">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <p>
          {isRtl
            ? 'توثيق النزاهة: تصدر تذاكر السحب تلقائياً كميزة مرفقة مع شراء المساقات والأجزاء التدريبية أو كمكافأة دعوة عند تسجيل 5 أصدقاء موثقين. التذاكر غير قابلة للبيع المنفصل، وتُجرى جميع السحوبات بتشفير SHA-256 قابل للتحقق العلني.'
            : 'Fairness Verification: Draw tickets are issued automatically with course/part purchases or as invite bonuses per 5 verified friend signups. Tickets are never sold separately, and all draws are cryptographically verified via SHA-256.'}
        </p>
      </div>

      {/* Shared Admin-Coordinated Withdrawal Modal */}
      <PayoutRequestModal
        isOpen={isPayoutModalOpen}
        onClose={() => setIsPayoutModalOpen(false)}
        unpaidAvailableCents={wallet.available_cents}
        minimumPayoutCents={wallet.minimum_payout_cents}
        minimumPayoutFormatted={wallet.minimum_payout_formatted}
      />
    </div>
  );
}
