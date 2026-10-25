'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import { useAdminAnalytics, AnalyticsPeriod } from '@/hooks/admin/useAdminAnalytics';
import { AnalyticsTrendLineChart } from '@/components/admin/AnalyticsTrendLineChart';
import {
  useSlidingTabIndicator,
  AdminSlidingPill,
  AdminAnimatedContent,
} from '@/components/admin/AdminAnimatedTabs';
import { getApiBaseUrl } from '@/lib/api-client';
import {
  BarChart3,
  Calendar,
  TrendingUp,
  Ticket,
  Users,
  Crosshair,
  Shuffle,
  ChevronDown,
  ChevronUp,
  Trophy,
  Download,
  Loader2,
  Globe,
  Monitor,
  Smartphone,
  Activity,
  BookOpen,
  ArrowRight,
  ArrowLeft,
  Filter,
  Table2,
} from 'lucide-react';

function formatUsdFromCents(cents: number = 0): string {
  return `$${(cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminAnalyticsPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const { showSuccess, showError } = useAdminFeedback();

  const [selectedPeriod, setSelectedPeriod] = useState<AnalyticsPeriod>('30d');
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [showAllDays, setShowAllDays] = useState<boolean>(false);
  const [showDetailedTables, setShowDetailedTables] = useState<boolean>(false);
  const [isExportingCsv, setIsExportingCsv] = useState<boolean>(false);

  const { analytics, isLoading } = useAdminAnalytics(
    true,
    selectedPeriod,
    selectedPeriod === 'month' ? selectedMonth : undefined
  );

  const availableMonths = analytics?.period_meta?.available_months ?? [];
  const dailySeries = analytics?.daily_series ?? [];
  const visibleDailyRows = showAllDays ? dailySeries : dailySeries.slice(0, 7);
  const winnersBreakdown = analytics?.winners_breakdown;
  const last10Winners = analytics?.last_10_winners ?? [];
  const topCourses = analytics?.top_courses ?? [];
  const traffic = analytics?.traffic;
  const funnel = analytics?.learner_funnel;
  const revenueDelta = analytics?.financial?.revenue_delta_percent ?? 0;

  const periodOptions: { id: AnalyticsPeriod; labelAr: string; labelEn: string }[] = [
    { id: 'today', labelAr: 'اليوم', labelEn: 'Today' },
    { id: '7d', labelAr: 'آخر 7 أيام', labelEn: 'Last 7 Days' },
    { id: '15d', labelAr: 'آخر 15 يوم', labelEn: 'Last 15 Days' },
    { id: '30d', labelAr: 'آخر 30 يوم', labelEn: 'Last 30 Days' },
    { id: '90d', labelAr: 'آخر 90 يوم', labelEn: 'Last 90 Days' },
    { id: 'this_month', labelAr: 'هذا الشهر', labelEn: 'This Month' },
    { id: 'last_month', labelAr: 'الشهر السابق', labelEn: 'Last Month' },
    { id: 'month', labelAr: 'اختيار الشهر', labelEn: 'Select Month' },
    { id: 'all', labelAr: 'الكل', labelEn: 'All Time' },
  ];

  const periodOrder = periodOptions.map((o) => o.id);
  const { trackRef: periodTrackRef, sliderMetrics: periodSlider } =
    useSlidingTabIndicator<HTMLDivElement>(selectedPeriod, isAr);

  const handleExportCsv = async () => {
    setIsExportingCsv(true);
    try {
      const token =
        typeof window !== 'undefined' ? localStorage.getItem('knzin_auth_token') : null;
      const params = new URLSearchParams({ period: selectedPeriod });
      if (selectedPeriod === 'month' && selectedMonth) {
        params.set('month', selectedMonth);
      }

      const response = await fetch(
        `${getApiBaseUrl()}/admin/analytics/export?${params.toString()}`,
        {
          method: 'GET',
          headers: {
            Accept: 'text/csv',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      link.href = downloadUrl;
      link.download = `knzin-analytics-${selectedPeriod}-${dateStr}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      showSuccess(
        isAr
          ? 'تم تصدير تقرير التحليلات المالية والزيارات بصيغة CSV بنجاح.'
          : 'Exported financial & platform analytics report to CSV.'
      );
    } catch (err: any) {
      showError(
        err?.message ||
          (isAr ? 'تعذر تصدير تقرير التحليلات CSV.' : 'Failed to export analytics CSV.')
      );
    } finally {
      setIsExportingCsv(false);
    }
  };

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <div
        className="space-y-6 bg-app-bg text-content-primary font-sans"
        style={{ fontFamily: 'var(--font-tajawal), sans-serif' }}
        data-testid="admin-analytics-page"
      >
        {/* 1. Page Header & Live Visitors Indicator (Flat Header — No Outer Card Box) */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-border-subtle">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-primary">
              <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isAr
                  ? 'ملخص الأداء المالي ونشاط المنصة المبسط'
                  : 'Simplified Financial & Platform Analytics'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-content-primary">
              {isAr
                ? 'التحليلات المالية وإحصائيات المنصة والزيارات'
                : 'Financial & Platform Analytics Command Center'}
            </h1>
            <p className="text-xs sm:text-sm text-content-secondary">
              {isAr
                ? 'نظرة واضحة ومباشرة على إجمالي المبيعات ($)، صافي ربح المنصة، عمولات الشركاء (40%)، وحركة الزوار والطلبات.'
                : 'A clear, at-a-glance view of total USD sales, net platform profit, 40% partner commissions, and visitor trends.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live Active Visitors Pulse */}
            <div
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-xs font-bold text-content-primary"
              data-testid="live-visitors-badge"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span>{isAr ? 'الزوار النشطون الآن:' : 'Live Visitors Now:'}</span>
              <bdi dir="ltr" className="font-mono font-extrabold text-emerald-400">
                {traffic?.live_active_visitors ?? 0}
              </bdi>
            </div>

            {/* Export Analytics CSV CTA */}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={isExportingCsv}
              data-testid="btn-export-analytics-csv"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold min-h-10 px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              {isExportingCsv ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isAr ? 'تصدير التقرير (CSV)' : 'Export CSV Report'}</span>
            </button>
          </div>
        </div>

        {/* 2. Period Filter Tabs + Core KPIs + Interactive Trend Line Chart (Flat Canvas — No Giant Wrapper Card) */}
        <section
          className="space-y-6"
          data-testid="admin-financial-command-center"
        >
          {/* Period Filter Bar */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-content-primary">
              <Filter className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span>
                {isAr
                  ? 'اختر الفترة الزمنية لتحديث المؤشرات والمنحنى البياني:'
                  : 'Select Time Period to update all KPIs and the Line Chart:'}
              </span>
            </div>

            <div
              ref={periodTrackRef}
              role="tablist"
              aria-label={isAr ? 'تبويبات الفترة الزمنية' : 'Analytics period filter tabs'}
              className="relative flex flex-wrap items-center gap-1.5"
              data-testid="financial-period-filter-bar"
            >
              <AdminSlidingPill
                sliderMetrics={periodSlider}
                variant="amber"
                roundedClassName="rounded-xl"
                data-testid="financial-period-sliding-pill"
              />
              {periodOptions.map((opt) => {
                const isActive = selectedPeriod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-active-tab={isActive ? 'true' : 'false'}
                    onClick={() => {
                      setSelectedPeriod(opt.id);
                      if (opt.id === 'month' && !selectedMonth && availableMonths.length > 0) {
                        setSelectedMonth(availableMonths[0]);
                      }
                    }}
                    data-testid={`financial-period-btn-${opt.id}`}
                    className={`relative z-20 min-h-9 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer border ${
                      isActive
                        ? periodSlider.ready
                          ? 'bg-transparent text-slate-950 border-transparent font-extrabold'
                          : 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs font-extrabold'
                        : 'bg-surface text-content-secondary hover:text-content-primary hover:border-primary border-border-subtle'
                    }`}
                  >
                    {isAr ? opt.labelAr : opt.labelEn}
                  </button>
                );
              })}

              {selectedPeriod === 'month' && (
                <div className="inline-flex items-center gap-1.5 ms-1">
                  <Calendar className="w-4 h-4 text-primary shrink-0" />
                  <select
                    value={selectedMonth || analytics?.period_meta?.month || ''}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    data-testid="financial-month-select"
                    aria-label={isAr ? 'اختر الشهر' : 'Select Month'}
                    className="min-h-9 px-2.5 py-1.5 rounded-xl bg-surface border border-border-subtle text-xs font-mono font-bold text-content-primary focus:outline-hidden focus:border-primary"
                  >
                    {availableMonths.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <AdminAnimatedContent
            activeKey={
              selectedPeriod === 'month' && selectedMonth
                ? `${selectedPeriod}-${selectedMonth}`
                : selectedPeriod
            }
            orderedKeys={periodOrder}
            isAr={isAr}
            className="space-y-6"
            data-testid="financial-period-animated-panel"
          >
          {/* 3. Simplified 4 Headline KPI Cards (Top-Level Cards — Not Nested Inside Another Card) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
            {/* Card 1: Total Sales & Tickets */}
            <div
              className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle flex flex-col justify-between space-y-3"
              data-testid="summary-card-gross-sales"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-content-primary">
                    {isAr ? '1. إجمالي المبيعات' : '1. Total Course Sales'}
                  </span>
                  <Ticket className="w-4 h-4 text-primary shrink-0" />
                </div>
                <div className="flex items-baseline gap-2">
                  <div className="text-2xl sm:text-3xl font-extrabold font-mono text-content-primary">
                    <bdi dir="ltr">
                      {isLoading
                        ? '...'
                        : formatUsdFromCents(analytics?.gross_course_sales_cents ?? 0)}
                    </bdi>
                  </div>
                  {!isLoading && revenueDelta !== 0 && (
                    <bdi
                      dir="ltr"
                      className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                        revenueDelta > 0
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {revenueDelta > 0 ? `+${revenueDelta}%` : `${revenueDelta}%`}
                    </bdi>
                  )}
                </div>
                <p className="text-[11px] text-content-secondary">
                  {isAr
                    ? 'كل ما دفعه المتعلمون لشراء الدورات والأجزاء'
                    : 'Total money paid by learners for bundles & parts'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border-subtle/60 text-[11px] text-content-secondary">
                <span>
                  {isAr ? 'باقات/أجزاء:' : 'Bundles/Parts:'}{' '}
                  <bdi dir="ltr" className="font-mono font-bold text-content-primary">
                    {analytics?.bundle_orders_count ?? 0} / {analytics?.part_orders_count ?? 0}
                  </bdi>
                </span>
                <span>
                  {isAr ? 'التذاكر:' : 'Tickets:'}{' '}
                  <bdi dir="ltr" className="font-mono font-bold text-primary">
                    {(analytics?.total_course_tickets_issued ?? 0).toLocaleString('en-US')}
                  </bdi>
                </span>
              </div>
            </div>

            {/* Card 2: Net Platform Profit (60% / 100%) */}
            <div
              className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle flex flex-col justify-between space-y-3"
              data-testid="summary-card-net-profit"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-content-primary">
                    {isAr ? '2. صافي ربح المنصة' : '2. Net Platform Profit'}
                  </span>
                  <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold font-mono text-emerald-400">
                  <bdi dir="ltr">
                    {isLoading
                      ? '...'
                      : formatUsdFromCents(analytics?.platform_net_profit_cents ?? 0)}
                  </bdi>
                </div>
                <p className="text-[11px] text-content-secondary">
                  {isAr
                    ? 'المبلغ الصافي الذي تحتفظ به المنصة (100% مباشر أو 60% محال)'
                    : 'Net revenue kept by KNZiN (100% direct or 60% referred)'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border-subtle/60 text-[11px] text-content-secondary">
                <span>
                  {isAr ? 'مباشر:' : 'Direct:'}{' '}
                  <bdi dir="ltr" className="font-mono font-bold text-content-primary">
                    {formatUsdFromCents(analytics?.direct_sales_revenue_cents ?? 0)}
                  </bdi>
                </span>
                <span>
                  {isAr ? 'الطلبات:' : 'Orders:'}{' '}
                  <bdi dir="ltr" className="font-mono font-bold text-emerald-400">
                    {analytics?.orders_count ?? 0}
                  </bdi>
                </span>
              </div>
            </div>

            {/* Card 3: 40% Partner Commissions */}
            <div
              className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle flex flex-col justify-between space-y-3"
              data-testid="summary-card-promoter-commissions"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-content-primary">
                    {isAr ? '3. عمولات الشركاء (40%)' : '3. Partner Commissions (40%)'}
                  </span>
                  <Users className="w-4 h-4 text-amber-400 shrink-0" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold font-mono text-amber-400">
                  <bdi dir="ltr">
                    {isLoading
                      ? '...'
                      : formatUsdFromCents(analytics?.promoter_commission_40_cents ?? 0)}
                  </bdi>
                </div>
                <p className="text-[11px] text-content-secondary">
                  {isAr
                    ? 'أرباح المسوقين المخصصة من المبيعات المحالة'
                    : '40% commission share earned by referring partners'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border-subtle/60 text-[11px] text-content-secondary">
                <span>
                  {isAr ? 'تم صرفها:' : 'Paid:'}{' '}
                  <bdi dir="ltr" className="font-mono font-bold text-content-primary">
                    {formatUsdFromCents(analytics?.promoter_paid_cents ?? 0)}
                  </bdi>
                </span>
                <span>
                  {isAr ? 'بالأرصدة:' : 'Balance:'}{' '}
                  <bdi dir="ltr" className="font-mono font-bold text-amber-400">
                    {formatUsdFromCents(analytics?.promoter_unpaid_cents ?? 0)}
                  </bdi>
                </span>
              </div>
            </div>

            {/* Card 4: Winners Summary (Triggered vs Random) */}
            <div
              className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle flex flex-col justify-between space-y-3"
              data-testid="summary-card-winners-breakdown"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-content-primary">
                    {isAr ? '4. ملخص الفائزين والتذاكر' : '4. Winners & Active Pool'}
                  </span>
                  <Crosshair className="w-4 h-4 text-primary shrink-0" />
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <span className="text-[10px] text-content-secondary block">
                      {isAr ? 'محدد إدارياً' : 'Triggered'}
                    </span>
                    <bdi dir="ltr" className="text-xl font-extrabold font-mono text-primary">
                      {winnersBreakdown?.triggered_count ?? 0}
                    </bdi>
                  </div>
                  <div className="text-end">
                    <span className="text-[10px] text-content-secondary block">
                      {isAr ? 'عشوائي آلي' : 'Auto Random'}
                    </span>
                    <bdi dir="ltr" className="text-xl font-extrabold font-mono text-emerald-400">
                      {winnersBreakdown?.auto_random_count ?? 0}
                    </bdi>
                  </div>
                </div>
                <p className="text-[11px] text-content-secondary">
                  {isAr
                    ? 'توزيع الفائزين ومخزون التذاكر الفعالة بالسحوبات'
                    : 'Winners split & active tickets currently in the draw pool'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border-subtle/60 text-[11px] text-content-secondary">
                <span>
                  {isAr ? 'تذاكر المتعلمين:' : 'Learner Pool:'}{' '}
                  <bdi dir="ltr" className="font-mono font-bold text-emerald-400">
                    {(analytics?.tickets_and_draws?.active_tickets_total ?? 0).toLocaleString('en-US')}
                  </bdi>
                </span>
                <span>
                  {isAr ? 'احتياطي الإدارة:' : 'Admin Pool:'}{' '}
                  <bdi dir="ltr" className="font-mono font-bold text-content-primary">
                    {(analytics?.admin_reserve_tickets?.active_count ?? 5000).toLocaleString('en-US')}
                  </bdi>
                </span>
              </div>
            </div>
          </div>

          {/* 4. MAIN SIMPLE LINE CHART (21st.dev / Dribbble Inspired Interactive Trend Curve) */}
          <AnalyticsTrendLineChart
            dailySeries={dailySeries}
            isLoading={isLoading}
            isAr={isAr}
            grossSalesCents={analytics?.gross_course_sales_cents ?? 0}
            netProfitCents={analytics?.platform_net_profit_cents ?? 0}
            commission40Cents={analytics?.promoter_commission_40_cents ?? 0}
            ordersCount={analytics?.orders_count ?? 0}
            ticketsIssuedCount={analytics?.total_course_tickets_issued ?? 0}
            totalSessions={traffic?.total_sessions ?? 0}
          />

          {/* 5. Simplified Website Traffic & Learner Conversion Funnel Row (Single Card Level — Zero Sub-Cards) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Traffic Telemetry Summary */}
            <div
              className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle space-y-3.5"
              data-testid="analytics-traffic-summary"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-subtle">
                <h3 className="text-sm font-bold text-content-primary flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary shrink-0" />
                  <span>
                    {isAr
                      ? 'ملخص حركة زوار المنصة'
                      : 'Website Visitor Traffic Summary'}
                  </span>
                </h3>
                <span className="text-[11px] text-content-secondary">
                  {isAr ? 'إحصائيات مباشرة' : 'Privacy-First Telemetry'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-0.5">
                  <span className="text-[11px] text-content-secondary block">
                    {isAr ? 'الزيارات (Sessions)' : 'Visits (Sessions)'}
                  </span>
                  <bdi dir="ltr" className="text-lg sm:text-xl font-extrabold font-mono text-content-primary">
                    {(traffic?.total_sessions ?? 0).toLocaleString('en-US')}
                  </bdi>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[11px] text-content-secondary block">
                    {isAr ? 'تصفح الصفحات' : 'Pageviews'}
                  </span>
                  <bdi dir="ltr" className="text-lg sm:text-xl font-extrabold font-mono text-primary">
                    {(traffic?.total_pageviews ?? 0).toLocaleString('en-US')}
                  </bdi>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[11px] text-content-secondary block">
                    {isAr ? 'معدل الارتداد' : 'Bounce Rate'}
                  </span>
                  <bdi dir="ltr" className="text-lg sm:text-xl font-extrabold font-mono text-amber-400">
                    {traffic?.bounce_rate_percent ?? 0}%
                  </bdi>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[11px] text-content-secondary block">
                    {isAr ? 'متوسط البقاء' : 'Avg. Stay'}
                  </span>
                  <bdi dir="ltr" className="text-lg sm:text-xl font-extrabold font-mono text-emerald-400">
                    {traffic?.avg_session_duration_seconds ?? 0}s
                  </bdi>
                </div>
              </div>
            </div>

            {/* Learner Conversion Funnel */}
            <div
              className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle space-y-3.5"
              data-testid="analytics-learner-funnel"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-subtle">
                <h3 className="text-sm font-bold text-content-primary flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary shrink-0" />
                  <span>
                    {isAr
                      ? 'رحلة المتعلم: من التسجيل إلى الشراء'
                      : 'Learner Journey: Signup to Buyer'}
                  </span>
                </h3>
                <bdi dir="ltr" className="text-xs font-mono font-bold text-emerald-400">
                  {isAr ? 'نسبة التحول للشراء:' : 'Buyer Conversion:'}{' '}
                  {funnel?.signup_to_buyer_rate ?? 0}%
                </bdi>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-0.5">
                  <span className="text-[11px] text-content-secondary block">
                    {isAr ? 'مسجلون بالحساب' : 'Registered'}
                  </span>
                  <bdi dir="ltr" className="text-lg sm:text-xl font-extrabold font-mono text-content-primary">
                    {(funnel?.registered_learners ?? 0).toLocaleString('en-US')}
                  </bdi>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[11px] text-content-secondary block">
                    {isAr ? 'بريد إلكتروني مفعل' : 'Verified Email'}
                  </span>
                  <bdi dir="ltr" className="text-lg sm:text-xl font-extrabold font-mono text-primary">
                    {(funnel?.verified_learners ?? 0).toLocaleString('en-US')}
                  </bdi>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[11px] text-content-secondary block">
                    {isAr ? 'مشترون فعليون' : 'Course Buyers'}
                  </span>
                  <bdi dir="ltr" className="text-lg sm:text-xl font-extrabold font-mono text-emerald-400">
                    {(funnel?.buyers_count ?? 0).toLocaleString('en-US')}
                  </bdi>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[11px] text-content-secondary block">
                    {isAr ? 'اشتروا أكثر من مرة' : 'Repeat Buyers'}
                  </span>
                  <bdi dir="ltr" className="text-lg sm:text-xl font-extrabold font-mono text-amber-400">
                    {(funnel?.repeat_buyers_count ?? 0).toLocaleString('en-US')}
                  </bdi>
                </div>
              </div>
            </div>
          </div>

          {/* 6. Top Courses, Countries & Devices Grid (Divided Lists — Zero Boxed Sub-Cards) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Top Courses by Revenue */}
            <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle space-y-2">
              <h3 className="text-sm font-bold text-content-primary flex items-center gap-2 pb-2 border-b border-border-subtle">
                <BookOpen className="w-4 h-4 text-primary shrink-0" />
                <span>{isAr ? 'أعلى الدورات مبيعاً ($)' : 'Top Courses by Revenue ($)'}</span>
              </h3>
              {topCourses.length === 0 ? (
                <p className="text-xs text-content-secondary py-4">
                  {isAr ? 'لا توجد مبيعات مسجلة في هذه الفترة.' : 'No course sales recorded in this period.'}
                </p>
              ) : (
                <div className="divide-y divide-border-subtle/60">
                  {topCourses.slice(0, 5).map((course) => (
                    <div
                      key={course.course_id}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-content-primary truncate">
                          {isAr ? course.title_ar : course.title_en}
                        </p>
                        <span className="text-[11px] text-content-secondary">
                          {isAr
                            ? `باقات: ${course.bundles_sold_count} • أجزاء: ${course.parts_sold_count}`
                            : `Bundles: ${course.bundles_sold_count} • Parts: ${course.parts_sold_count}`}
                        </span>
                      </div>
                      <bdi dir="ltr" className="font-mono font-bold text-emerald-400 shrink-0">
                        {formatUsdFromCents(course.revenue_cents)}
                      </bdi>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top Countries */}
            <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle space-y-2">
              <h3 className="text-sm font-bold text-content-primary flex items-center gap-2 pb-2 border-b border-border-subtle">
                <Globe className="w-4 h-4 text-primary shrink-0" />
                <span>{isAr ? 'توزيع الزوار حسب الدولة' : 'Visitors by Country'}</span>
              </h3>
              {(traffic?.countries ?? []).length === 0 ? (
                <p className="text-xs text-content-secondary py-4">
                  {isAr ? 'سيظهر التوزيع الجغرافي مع توافد الزوار.' : 'Geographic breakdown populates as visitors arrive.'}
                </p>
              ) : (
                <div className="divide-y divide-border-subtle/60">
                  {(traffic?.countries ?? []).slice(0, 5).map((c) => (
                    <div
                      key={c.country_code}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <span className="font-mono font-bold text-content-primary">
                        {c.country_code === 'UN' ? (isAr ? 'غير محدد (UN)' : 'Unspecified (UN)') : c.country_code}
                      </span>
                      <div className="flex items-center gap-2">
                        <bdi dir="ltr" className="font-mono text-content-secondary">
                          {c.sessions_count}
                        </bdi>
                        <bdi dir="ltr" className="font-mono font-bold text-primary">
                          ({c.share_percent}%)
                        </bdi>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Devices, OS & Browsers */}
            <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle space-y-2">
              <h3 className="text-sm font-bold text-content-primary flex items-center gap-2 pb-2 border-b border-border-subtle">
                <Monitor className="w-4 h-4 text-primary shrink-0" />
                <span>{isAr ? 'الأجهزة والمتصفحات' : 'Devices, OS & Browsers'}</span>
              </h3>
              {(traffic?.devices ?? []).length === 0 ? (
                <p className="text-xs text-content-secondary py-4">
                  {isAr ? 'ستظهر بيانات الأجهزة والمتصفحات تلقائياً.' : 'Device & browser metrics populate automatically.'}
                </p>
              ) : (
                <div className="divide-y divide-border-subtle/60">
                  {(traffic?.devices ?? []).slice(0, 5).map((d, idx) => (
                    <div
                      key={`${d.device_type}-${d.os}-${d.browser}-${idx}`}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {d.device_type === 'mobile' ? (
                          <Smartphone className="w-3.5 h-3.5 text-primary shrink-0" />
                        ) : (
                          <Monitor className="w-3.5 h-3.5 text-primary shrink-0" />
                        )}
                        <span className="font-medium text-content-primary truncate">
                          {d.os} • {d.browser}
                        </span>
                      </div>
                      <bdi dir="ltr" className="font-mono font-bold text-primary shrink-0">
                        {d.sessions_count} ({d.share_percent}%)
                      </bdi>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 7. Collapsible Detailed Audit Tables Toggle (Keeps screen calm while preserving full audit access) */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setShowDetailedTables((prev) => !prev)}
              data-testid="toggle-detailed-audit-tables"
              className="w-full p-4 rounded-2xl bg-surface hover:bg-surface-secondary border border-border-subtle flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-content-primary transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Table2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  {showDetailedTables
                    ? isAr
                      ? 'إخفاء الجداول الرقمية التفصيلية (التغير اليومي وتدقيق آخر 10 فائزين)'
                      : 'Hide Detailed Audit Tables (Day-by-Day Breakdown & Last 10 Winners)'
                    : isAr
                    ? 'عرض الجداول الرقمية التفصيلية (جدول الأيام + تدقيق آخر 10 فائزين)'
                    : 'View Detailed Audit Tables (Day-by-Day Breakdown + Last 10 Winners Audit)'}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-primary shrink-0">
                <span>{showDetailedTables ? (isAr ? 'طي الجداول' : 'Collapse') : (isAr ? 'فتح الجداول' : 'Expand')}</span>
                {showDetailedTables ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </span>
            </button>

            <div className={showDetailedTables ? 'space-y-6' : 'hidden'}>
              {/* 7A. Live Daily Breakdown Table (daily_series) */}
              <div className="space-y-3" data-testid="daily-financial-breakdown-section">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-content-primary flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                    <span>
                      {isAr
                        ? 'التغير اليومي للأرباح والنسب الموزعة والزيارات يوماً بيوم'
                        : 'Day-by-Day Profit, 40% Commissions & Traffic Breakdown'}
                    </span>
                  </h3>
                  {dailySeries.length > 7 && (
                    <button
                      type="button"
                      onClick={() => setShowAllDays((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer self-start sm:self-auto"
                    >
                      <span>
                        {showAllDays
                          ? isAr
                            ? 'طي الأيام (عرض أحدث 7 أيام)'
                            : 'Collapse (Show Latest 7 Days)'
                          : isAr
                          ? `عرض كل الأيام (${dailySeries.length} يوم)`
                          : `Show All Days (${dailySeries.length} days)`}
                      </span>
                      {showAllDays ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto rounded-xl border border-border-subtle bg-surface-secondary">
                  <table className="w-full text-xs text-start">
                    <thead>
                      <tr className="border-b border-border-subtle text-content-secondary bg-surface">
                        <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                        <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'عدد الطلبات' : 'Orders'}</th>
                        <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'إجمالي المبيعات ($)' : 'Gross Sales ($)'}</th>
                        <th className="py-2.5 px-4 text-start font-semibold">
                          {isAr ? 'النسب الموزعة للمروجين 40% ($)' : '40% Promoter Commissions ($)'}
                        </th>
                        <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الجلسات' : 'Sessions'}</th>
                        <th className="py-2.5 px-4 text-end font-semibold">
                          {isAr ? 'صافي ربح المنصة 60%/100% ($)' : 'Net Platform Profit ($)'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle/50">
                      {visibleDailyRows.map((row) => (
                        <tr key={row.date} className="hover:bg-surface">
                          <td className="py-2.5 px-4 font-mono font-bold text-content-primary">
                            <bdi dir="ltr">{row.date}</bdi>
                          </td>
                          <td className="py-2.5 px-4 font-mono text-content-secondary">
                            <bdi dir="ltr">{row.orders_count}</bdi>
                          </td>
                          <td className="py-2.5 px-4 font-mono font-semibold text-content-primary">
                            <bdi dir="ltr">{formatUsdFromCents(row.gross_sales_cents)}</bdi>
                          </td>
                          <td className="py-2.5 px-4 font-mono font-semibold text-amber-400">
                            <bdi dir="ltr">{formatUsdFromCents(row.promoter_commission_40_cents)}</bdi>
                          </td>
                          <td className="py-2.5 px-4 font-mono text-content-secondary">
                            <bdi dir="ltr">{row.sessions_count ?? 0}</bdi>
                          </td>
                          <td className="py-2.5 px-4 font-mono font-bold text-emerald-400 text-end">
                            <bdi dir="ltr">{formatUsdFromCents(row.platform_net_profit_cents)}</bdi>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 7B. Last 10 Winners Ticket Revenue Audit Table (last_10_winners) */}
              <div className="space-y-3" data-testid="last-10-winners-audit-section">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-content-primary flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-primary shrink-0" />
                    <span>
                      {isAr
                        ? 'تدقيق آخر 10 فائزين وإيراد التذكرة للمنصة'
                        : 'Last 10 Winners & Ticket Revenue Audit'}
                    </span>
                  </h3>
                  <Link
                    href={`/${locale}/admin/draws`}
                    className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
                  >
                    <span>{isAr ? 'إدارة السحوبات وتحديد الفائزين' : 'Manage Draws & Select Winners'}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {last10Winners.length === 0 ? (
                  <div className="p-6 rounded-xl border border-border-subtle bg-surface-secondary text-center text-xs text-content-secondary">
                    {isAr ? 'لا يوجد فائزون مسجلون بعد.' : 'No winners recorded yet.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border-subtle bg-surface-secondary">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="border-b border-border-subtle text-content-secondary bg-surface">
                          <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'رقم التذكرة' : 'Ticket Serial'}</th>
                          <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'السحب' : 'Draw'}</th>
                          <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'الفائز' : 'Winner'}</th>
                          <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'قيمة الجائزة' : 'Prize ($)'}</th>
                          <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'طريقة الاختيار' : 'Selection Mode'}</th>
                          <th className="py-2.5 px-4 text-start font-semibold">{isAr ? 'مصدر التذكرة' : 'Ticket Source'}</th>
                          <th className="py-2.5 px-4 text-end font-semibold">{isAr ? 'إيراد التذكرة' : 'Order Revenue'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle/50">
                        {last10Winners.map((w) => {
                          const isTargeted = w.selection_mode !== 'random_real';
                          const isAdminReserve = w.source_type === 'admin_reserve';
                          return (
                            <tr key={w.id} className="hover:bg-surface">
                              <td className="py-2.5 px-4 font-mono font-bold text-primary">
                                <Link href={`/${locale}/admin/draws/${w.draw_id}`} className="hover:underline">
                                  <bdi dir="ltr">{w.winning_ticket_serial}</bdi>
                                </Link>
                              </td>
                              <td className="py-2.5 px-4 text-content-primary max-w-[180px] truncate">
                                {isAr ? w.draw_title_ar : w.draw_title_en}
                              </td>
                              <td className="py-2.5 px-4 text-content-secondary max-w-[180px] truncate">
                                {w.winner_masked_name}
                              </td>
                              <td className="py-2.5 px-4 font-mono font-bold text-content-primary">
                                <bdi dir="ltr">${w.prize_valuation_usd.toLocaleString('en-US')}</bdi>
                              </td>
                              <td className="py-2.5 px-4">
                                <span
                                  className={`inline-flex items-center gap-1 font-bold ${
                                    isTargeted ? 'text-primary' : 'text-emerald-400'
                                  }`}
                                >
                                  {isTargeted ? (
                                    <Crosshair className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <Shuffle className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>
                                    {isTargeted
                                      ? isAr
                                        ? 'محدد إدارياً'
                                        : 'Targeted'
                                      : isAr
                                      ? 'عشوائي حقيقي'
                                      : 'Auto Random'}
                                  </span>
                                </span>
                              </td>
                              <td className="py-2.5 px-4 text-content-secondary">
                                {isAdminReserve
                                  ? isAr
                                    ? 'تذكرة إدارية (#KNZ-ADM)'
                                    : 'Admin Reserve (#KNZ-ADM)'
                                  : isAr
                                  ? 'تذكرة مشتري حقيقي'
                                  : 'Paid Learner Ticket'}
                              </td>
                              <td className="py-2.5 px-4 font-mono font-bold text-end text-content-primary">
                                <bdi dir="ltr">{formatUsdFromCents(w.order_revenue_cents)}</bdi>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
          </AdminAnimatedContent>
        </section>
      </div>
    </AdminGuard>
  );
}
