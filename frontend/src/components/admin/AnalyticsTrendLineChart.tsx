'use client';

import React, { useMemo, useState } from 'react';
import { DailyAnalyticsRow } from '@/hooks/admin/useAdminAnalytics';
import {
  useSlidingTabIndicator,
  AdminSlidingPill,
  AdminAnimatedContent,
} from '@/components/admin/AdminAnimatedTabs';
import {
  TrendingUp,
  Activity,
  Sparkles,
  DollarSign,
  Users,
  Calendar,
  Eye,
  EyeOff,
} from 'lucide-react';

export type ChartMode = 'financial' | 'activity';

interface AnalyticsTrendLineChartProps {
  dailySeries: DailyAnalyticsRow[];
  isLoading: boolean;
  isAr: boolean;
  grossSalesCents: number;
  netProfitCents: number;
  commission40Cents: number;
  ordersCount: number;
  ticketsIssuedCount: number;
  totalSessions: number;
}

interface MetricConfig {
  id: string;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  color: string;
  gradientId: string;
  isCurrency: boolean;
  getValue: (row: DailyAnalyticsRow) => number;
  getTotal: () => number;
}

function formatUsdShort(cents: number = 0): string {
  const dollars = cents / 100;
  if (dollars >= 1000) {
    return `$${(dollars / 1000).toFixed(1)}k`;
  }
  return `$${dollars.toLocaleString('en-US', {
    minimumFractionDigits: dollars % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatUsdFull(cents: number = 0): string {
  return `$${(cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatShortDate(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return dateStr;
  // YYYY-MM-DD -> MM/DD
  return `${dateStr.slice(5, 7)}/${dateStr.slice(8, 10)}`;
}

/**
 * Generates a smooth cubic Bezier SVG path through an array of {x, y} coordinates.
 */
function buildSmoothSvgPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${Math.max(0, p.x - 24)} ${p.y} L ${p.x + 24} ${p.y}`;
  }

  let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const controlX1 = curr.x + (next.x - curr.x) * 0.35;
    const controlY1 = curr.y;
    const controlX2 = curr.x + (next.x - curr.x) * 0.65;
    const controlY2 = next.y;
    path += ` C ${controlX1.toFixed(1)} ${controlY1.toFixed(1)}, ${controlX2.toFixed(1)} ${controlY2.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }
  return path;
}

export function AnalyticsTrendLineChart({
  dailySeries,
  isLoading,
  isAr,
  grossSalesCents,
  netProfitCents,
  commission40Cents,
  ordersCount,
  ticketsIssuedCount,
  totalSessions,
}: AnalyticsTrendLineChartProps) {
  const [mode, setMode] = useState<ChartMode>('financial');
  const [hiddenSeries, setHiddenSeries] = useState<Record<string, boolean>>({});
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const { trackRef: modeTrackRef, sliderMetrics: modeSlider } =
    useSlidingTabIndicator<HTMLDivElement>(mode, isAr);

  // Reverse backend newest-first series into chronological order (oldest -> newest) for left-to-right plotting
  const chronologicalSeries = useMemo(() => {
    if (!dailySeries || dailySeries.length === 0) return [];
    return [...dailySeries].reverse();
  }, [dailySeries]);

  const financialMetrics: MetricConfig[] = useMemo(
    () => [
      {
        id: 'gross',
        labelAr: 'إجمالي المبيعات ($)',
        labelEn: 'Gross Sales ($)',
        descAr: 'كل ما دفعه المتعلمون لشراء الدورات',
        descEn: 'Total money paid by course buyers',
        color: '#f59e0b', // Amber-500
        gradientId: 'grad-gross-amber',
        isCurrency: true,
        getValue: (r) => r.gross_sales_cents ?? 0,
        getTotal: () => grossSalesCents,
      },
      {
        id: 'net',
        labelAr: 'صافي ربح المنصة (60%/100%)',
        labelEn: 'Net Platform Profit ($)',
        descAr: 'الربح الصافي للمنصة بعد خصم عمولة الشركاء',
        descEn: 'What KNZiN keeps after partner commissions',
        color: '#10b981', // Emerald-500
        gradientId: 'grad-net-emerald',
        isCurrency: true,
        getValue: (r) => r.platform_net_profit_cents ?? 0,
        getTotal: () => netProfitCents,
      },
      {
        id: 'commission',
        labelAr: 'عمولات الشركاء (40%)',
        labelEn: '40% Partner Commissions ($)',
        descAr: 'حصة المسوقين من المبيعات المحالة',
        descEn: '40% share earned by referring partners',
        color: '#38bdf8', // Sky-400
        gradientId: 'grad-comm-sky',
        isCurrency: true,
        getValue: (r) => r.promoter_commission_40_cents ?? 0,
        getTotal: () => commission40Cents,
      },
    ],
    [grossSalesCents, netProfitCents, commission40Cents]
  );

  const activityMetrics: MetricConfig[] = useMemo(
    () => [
      {
        id: 'sessions',
        labelAr: 'زيارات المنصة (Sessions)',
        labelEn: 'Website Visits (Sessions)',
        descAr: 'عدد جلسات الزوار على الموقع',
        descEn: 'Visitor sessions across the platform',
        color: '#f59e0b', // Amber-500
        gradientId: 'grad-sessions-amber',
        isCurrency: false,
        getValue: (r) => r.sessions_count ?? 0,
        getTotal: () => totalSessions,
      },
      {
        id: 'orders',
        labelAr: 'عمليات الشراء المكتملة',
        labelEn: 'Completed Orders',
        descAr: 'عدد طلبات الشراء المدفوعة بنجاح',
        descEn: 'Successfully paid course orders',
        color: '#10b981', // Emerald-500
        gradientId: 'grad-orders-emerald',
        isCurrency: false,
        getValue: (r) => r.orders_count ?? 0,
        getTotal: () => ordersCount,
      },
      {
        id: 'tickets',
        labelAr: 'تذاكر السحب الممنوحة',
        labelEn: 'Tickets Issued',
        descAr: 'تذاكر السحب الترويجية للمشترين',
        descEn: 'Promotional draw tickets granted to buyers',
        color: '#a855f7', // Purple-500
        gradientId: 'grad-tickets-purple',
        isCurrency: false,
        getValue: (r) => r.tickets_count ?? 0,
        getTotal: () => ticketsIssuedCount,
      },
    ],
    [totalSessions, ordersCount, ticketsIssuedCount]
  );

  const activeMetricsList = mode === 'financial' ? financialMetrics : activityMetrics;

  const visibleMetrics = useMemo(() => {
    const filtered = activeMetricsList.filter((m) => !hiddenSeries[m.id]);
    return filtered.length > 0 ? filtered : [activeMetricsList[0]];
  }, [activeMetricsList, hiddenSeries]);

  const toggleSeries = (id: string) => {
    setHiddenSeries((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      const stillVisible = activeMetricsList.filter((m) => !next[m.id]);
      if (stillVisible.length === 0) {
        return prev; // Always keep at least 1 line visible
      }
      return next;
    });
  };

  // SVG Canvas Dimensions
  const svgWidth = 860;
  const svgHeight = 280;
  const padLeft = 58;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;
  const baselineY = padTop + plotHeight;

  // Compute Y-axis scale with safe zero-division protection
  const maxVal = useMemo(() => {
    if (chronologicalSeries.length === 0) return mode === 'financial' ? 1000 : 10;
    let highest = 0;
    for (const row of chronologicalSeries) {
      for (const m of visibleMetrics) {
        const val = m.getValue(row);
        if (val > highest) highest = val;
      }
    }
    if (highest <= 0) {
      return mode === 'financial' ? 1000 : 10; // $10.00 or 10 units default ceiling when all zeros
    }
    return Math.ceil(highest * 1.12);
  }, [chronologicalSeries, visibleMetrics, mode]);

  const safeMaxVal = Math.max(maxVal, 1);

  // Map data points to SVG coordinates
  const seriesCoordinates = useMemo(() => {
    const count = chronologicalSeries.length;
    const safeDenom = Math.max(count - 1, 1);

    return visibleMetrics.map((metric) => {
      const points = chronologicalSeries.map((row, idx) => {
        const x =
          count === 1
            ? padLeft + plotWidth / 2
            : padLeft + (idx / safeDenom) * plotWidth;
        const val = metric.getValue(row);
        const ratio = Math.min(1, Math.max(0, val / safeMaxVal));
        const y = padTop + plotHeight - ratio * plotHeight;
        return { x, y, val, date: row.date, row };
      });

      const linePath = buildSmoothSvgPath(points);
      const areaPath =
        points.length > 1
          ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${points[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
          : '';

      return {
        metric,
        points,
        linePath,
        areaPath,
      };
    });
  }, [chronologicalSeries, visibleMetrics, safeMaxVal, padLeft, plotWidth, padTop, plotHeight, baselineY]);

  // Y-axis grid ticks (4 levels: 0%, 33%, 66%, 100%)
  const yTicks = useMemo(() => {
    return [0, 0.33, 0.66, 1].map((ratio) => {
      const value = Math.round(safeMaxVal * ratio);
      const y = padTop + plotHeight - ratio * plotHeight;
      const label =
        mode === 'financial' ? formatUsdShort(value) : value.toLocaleString('en-US');
      return { ratio, value, y, label };
    });
  }, [safeMaxVal, padTop, plotHeight, mode]);

  // X-axis date ticks (up to 6 evenly spaced labels)
  const xTicks = useMemo(() => {
    const count = chronologicalSeries.length;
    if (count === 0) return [];
    if (count === 1) {
      return [
        {
          x: padLeft + plotWidth / 2,
          label: chronologicalSeries[0].date,
        },
      ];
    }
    const maxLabels = Math.min(count, 6);
    const step = Math.max(1, Math.floor((count - 1) / (maxLabels - 1)));
    const indices: number[] = [];
    for (let i = 0; i < count; i += step) {
      indices.push(i);
    }
    if (indices[indices.length - 1] !== count - 1) {
      indices.push(count - 1);
    }
    const safeDenom = Math.max(count - 1, 1);
    return indices.map((idx) => ({
      x: padLeft + (idx / safeDenom) * plotWidth,
      label: formatShortDate(chronologicalSeries[idx].date),
    }));
  }, [chronologicalSeries, padLeft, plotWidth]);

  // Active point for tooltip/summary (defaults to latest day when not hovering)
  const activeIndex =
    hoverIndex !== null && hoverIndex >= 0 && hoverIndex < chronologicalSeries.length
      ? hoverIndex
      : chronologicalSeries.length > 0
      ? chronologicalSeries.length - 1
      : null;

  const activeRow = activeIndex !== null ? chronologicalSeries[activeIndex] : null;
  const activePointX =
    activeIndex !== null && chronologicalSeries.length > 0
      ? chronologicalSeries.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (activeIndex / Math.max(chronologicalSeries.length - 1, 1)) * plotWidth
      : null;

  // Peak Day & Average calculation for quick executive understanding
  const { peakDay, avgDailyPrimary } = useMemo(() => {
    if (chronologicalSeries.length === 0) {
      return { peakDay: null, avgDailyPrimary: 0 };
    }
    const primaryMetric = activeMetricsList[0];
    let bestRow = chronologicalSeries[0];
    let sum = 0;
    for (const row of chronologicalSeries) {
      const v = primaryMetric.getValue(row);
      sum += v;
      if (v > primaryMetric.getValue(bestRow)) {
        bestRow = row;
      }
    }
    return {
      peakDay: bestRow,
      avgDailyPrimary: Math.round(sum / Math.max(chronologicalSeries.length, 1)),
    };
  }, [chronologicalSeries, activeMetricsList]);

  return (
    <div
      className="p-4 sm:p-6 rounded-2xl bg-surface border border-border-subtle space-y-5"
      data-testid="analytics-main-line-chart"
    >
      {/* 1. Plain-Language Executive Takeaway Header (Flat inside the card — zero nested box) */}
      <div
        className="pb-4 border-b border-border-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        data-testid="analytics-executive-takeaway"
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-primary">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              {isAr ? 'ملخص الأداء بلغة مبسطة' : 'Plain-Language Executive Summary'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-content-primary leading-relaxed">
            {isAr ? (
              <>
                في هذه الفترة، حققت المنصة مبيعات إجمالية بقيمة{' '}
                <bdi dir="ltr" className="font-mono font-extrabold text-amber-400">
                  {formatUsdFull(grossSalesCents)}
                </bdi>{' '}
                من{' '}
                <bdi dir="ltr" className="font-mono font-bold text-content-primary">
                  {ordersCount}
                </bdi>{' '}
                طلب شراء، واحتفظت المنصة بصافي ربح{' '}
                <bdi dir="ltr" className="font-mono font-extrabold text-emerald-400">
                  {formatUsdFull(netProfitCents)}
                </bdi>{' '}
                بعد تخصيص{' '}
                <bdi dir="ltr" className="font-mono font-bold text-sky-400">
                  {formatUsdFull(commission40Cents)}
                </bdi>{' '}
                لشركاء التسويق (40%)، مع{' '}
                <bdi dir="ltr" className="font-mono font-bold text-content-primary">
                  {totalSessions.toLocaleString('en-US')}
                </bdi>{' '}
                زيارة للموقع.
              </>
            ) : (
              <>
                In this period, the platform generated{' '}
                <bdi dir="ltr" className="font-mono font-extrabold text-amber-400">
                  {formatUsdFull(grossSalesCents)}
                </bdi>{' '}
                in total sales across{' '}
                <bdi dir="ltr" className="font-mono font-bold text-content-primary">
                  {ordersCount}
                </bdi>{' '}
                orders, keeping{' '}
                <bdi dir="ltr" className="font-mono font-extrabold text-emerald-400">
                  {formatUsdFull(netProfitCents)}
                </bdi>{' '}
                in net profit after{' '}
                <bdi dir="ltr" className="font-mono font-bold text-sky-400">
                  {formatUsdFull(commission40Cents)}
                </bdi>{' '}
                in 40% partner commissions, with{' '}
                <bdi dir="ltr" className="font-mono font-bold text-content-primary">
                  {totalSessions.toLocaleString('en-US')}
                </bdi>{' '}
                website visits.
              </>
            )}
          </p>
        </div>

        {/* 2-Mode Chart Switcher (Money vs. Platform Activity) */}
        <div
          ref={modeTrackRef}
          className="relative inline-flex items-center p-1 rounded-xl bg-surface-secondary border border-border-subtle self-start lg:self-center shrink-0"
          data-testid="analytics-chart-mode-switcher"
          role="tablist"
          aria-label={isAr ? 'نوع الرسم البياني' : 'Chart Metric Mode'}
        >
          <AdminSlidingPill
            sliderMetrics={modeSlider}
            variant="amber"
            roundedClassName="rounded-lg"
            data-testid="analytics-chart-mode-sliding-pill"
          />

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'financial'}
            data-active-tab={mode === 'financial' ? 'true' : 'false'}
            onClick={() => {
              setMode('financial');
              setHiddenSeries({});
            }}
            data-testid="chart-mode-financial"
            className={`relative z-20 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors duration-200 cursor-pointer ${
              mode === 'financial'
                ? modeSlider.ready
                  ? 'bg-transparent text-slate-950 font-extrabold'
                  : 'bg-amber-500 text-slate-950 font-extrabold shadow-2xs'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5 shrink-0" />
            <span>{isAr ? 'المبيعات والأرباح ($)' : 'Money & Profit ($)'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'activity'}
            data-active-tab={mode === 'activity' ? 'true' : 'false'}
            onClick={() => {
              setMode('activity');
              setHiddenSeries({});
            }}
            data-testid="chart-mode-activity"
            className={`relative z-20 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors duration-200 cursor-pointer ${
              mode === 'activity'
                ? modeSlider.ready
                  ? 'bg-transparent text-slate-950 font-extrabold'
                  : 'bg-amber-500 text-slate-950 font-extrabold shadow-2xs'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <Activity className="w-3.5 h-3.5 shrink-0" />
            <span>{isAr ? 'الزوار والطلبات والتذاكر' : 'Visitors, Orders & Tickets'}</span>
          </button>
        </div>
      </div>

      <AdminAnimatedContent
        activeKey={mode}
        orderedKeys={['financial', 'activity']}
        isAr={isAr}
        className="space-y-5"
        data-testid="analytics-chart-animated-panel"
      >
      {/* 2. Interactive Legend Metrics (Flat divided strip — zero nested cards) */}
      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-5 pb-4 border-b border-border-subtle"
        data-testid="analytics-chart-legend"
      >
        {activeMetricsList.map((m) => {
          const isHidden = Boolean(hiddenSeries[m.id]);
          const totalVal = m.getTotal();
          const formattedTotal = m.isCurrency
            ? formatUsdFull(totalVal)
            : totalVal.toLocaleString('en-US');

          return (
            <button
              key={m.id}
              type="button"
              onClick={() => toggleSeries(m.id)}
              data-testid={`chart-legend-pill-${m.id}`}
              style={{ borderInlineStartColor: isHidden ? undefined : m.color }}
              className={`ps-3 py-1 border-s-[3px] text-start transition-all cursor-pointer flex items-center justify-between gap-3 ${
                isHidden
                  ? 'border-s-border-subtle opacity-50 hover:opacity-80'
                  : 'hover:opacity-90'
              }`}
            >
              <div className="min-w-0 space-y-0.5">
                <span className="text-xs font-extrabold text-content-primary block truncate">
                  {isAr ? m.labelAr : m.labelEn}
                </span>
                <p className="text-[11px] text-content-secondary truncate">
                  {isAr ? m.descAr : m.descEn}
                </p>
              </div>

              <div className="text-end shrink-0 flex flex-col items-end gap-0.5">
                <bdi
                  dir="ltr"
                  className="text-sm sm:text-base font-extrabold font-mono"
                  style={{ color: isHidden ? undefined : m.color }}
                >
                  {isLoading ? '...' : formattedTotal}
                </bdi>
                <span className="inline-flex items-center gap-1 text-[10px] text-content-secondary">
                  {isHidden ? (
                    <>
                      <EyeOff className="w-3 h-3" />
                      <span>{isAr ? 'مخفي' : 'Hidden'}</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3" />
                      <span>{isAr ? 'معروض' : 'Visible'}</span>
                    </>
                  )}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Main Interactive SVG Line Chart + Live Scrubbing Inspector (Directly in card — zero inner box) */}
      <div className="space-y-4">
        {/* Top Inspector Bar: Shows Hovered Day (or Latest Day) values clearly */}
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
          data-testid="analytics-chart-tooltip"
        >
          <div className="flex items-center gap-2 text-xs">
            <Calendar className="w-4 h-4 text-primary shrink-0" />
            <span className="font-bold text-content-secondary">
              {hoverIndex !== null
                ? isAr
                  ? 'بيانات اليوم المحدد بالمؤشر:'
                  : 'Inspected Day:'
                : isAr
                ? 'أحدث يوم في الفترة:'
                : 'Latest Day in Period:'}
            </span>
            <bdi dir="ltr" className="font-mono font-extrabold text-content-primary px-2 py-0.5 rounded-md bg-surface-secondary border border-border-subtle">
              {activeRow?.date ?? '—'}
            </bdi>
          </div>

          {activeRow && (
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs">
              {visibleMetrics.map((m) => {
                const dayVal = m.getValue(activeRow);
                return (
                  <div key={m.id} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: m.color }}
                    />
                    <span className="text-content-secondary font-medium">
                      {isAr ? m.labelAr : m.labelEn}:
                    </span>
                    <bdi
                      dir="ltr"
                      className="font-mono font-extrabold"
                      style={{ color: m.color }}
                    >
                      {m.isCurrency
                        ? formatUsdFull(dayVal)
                        : dayVal.toLocaleString('en-US')}
                    </bdi>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* SVG Curve Plot Area (forced dir="ltr" so time axis always flows left -> right) */}
        <div className="relative w-full overflow-hidden" dir="ltr">
          {isLoading ? (
            <div className="h-[260px] flex items-center justify-center text-xs text-content-secondary animate-pulse">
              {isAr ? 'جارِ رسم المنحنى البياني...' : 'Rendering analytics trend chart...'}
            </div>
          ) : chronologicalSeries.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-xs text-content-secondary">
              {isAr ? 'لا توجد بيانات زمنية مسجلة في هذه الفترة.' : 'No time-series data recorded in this period.'}
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-[230px] sm:h-[270px] overflow-visible select-none"
              role="img"
              aria-label={
                isAr
                  ? 'الرسم البياني الخطي للتحليلات المالية والمنصة'
                  : 'Financial and platform analytics trend line chart'
              }
              onMouseLeave={() => setHoverIndex(null)}
            >
              <defs>
                {activeMetricsList.map((m) => (
                  <linearGradient
                    key={m.gradientId}
                    id={m.gradientId}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor={m.color} stopOpacity="0.28" />
                    <stop offset="85%" stopColor={m.color} stopOpacity="0.02" />
                    <stop offset="100%" stopColor={m.color} stopOpacity="0.0" />
                  </linearGradient>
                ))}
              </defs>

              {/* Horizontal Grid Lines & Y-Axis Labels */}
              {yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={padLeft}
                    y1={tick.y}
                    x2={svgWidth - padRight}
                    y2={tick.y}
                    stroke="currentColor"
                    className="text-border-subtle"
                    strokeWidth="1"
                    strokeDasharray={idx === 0 ? undefined : '4 4'}
                  />
                  <text
                    x={padLeft - 10}
                    y={tick.y + 4}
                    textAnchor="end"
                    className="fill-content-secondary font-mono text-[11px]"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {/* X-Axis Date Labels */}
              {xTicks.map((tick, idx) => (
                <text
                  key={idx}
                  x={tick.x}
                  y={svgHeight - 10}
                  textAnchor="middle"
                  className="fill-content-secondary font-mono text-[11px]"
                >
                  {tick.label}
                </text>
              ))}

              {/* Area Fills & Smooth Cubic Bezier Lines */}
              {seriesCoordinates.map(({ metric, points, linePath, areaPath }) => (
                <g key={metric.id}>
                  {areaPath && (
                    <path
                      d={areaPath}
                      fill={`url(#${metric.gradientId})`}
                      className="transition-all duration-300"
                    />
                  )}
                  <path
                    d={linePath}
                    fill="none"
                    stroke={metric.color}
                    strokeWidth="2.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-all duration-300"
                  />
                  {/* Data Nodes (shown when <= 15 days or on active/hovered day) */}
                  {points.map((pt, idx) => {
                    const isHovered = idx === activeIndex;
                    const showDot = points.length <= 15 || isHovered;
                    if (!showDot) return null;
                    return (
                      <circle
                        key={pt.date}
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 5.5 : 3.2}
                        fill={metric.color}
                        stroke="#0f172a"
                        strokeWidth={isHovered ? 2 : 1.5}
                      />
                    );
                  })}
                </g>
              ))}

              {/* Active Vertical Crosshair Guide */}
              {activePointX !== null && (
                <line
                  x1={activePointX}
                  y1={padTop}
                  x2={activePointX}
                  y2={baselineY}
                  stroke="#f59e0b"
                  strokeWidth="1.25"
                  strokeDasharray="3 3"
                  opacity="0.7"
                />
              )}

              {/* Invisible Hover/Touch Hit Columns for Smooth Day-by-Day Scrubbing */}
              {chronologicalSeries.map((row, idx) => {
                const count = chronologicalSeries.length;
                const colWidth = plotWidth / Math.max(count, 1);
                const x =
                  count === 1
                    ? padLeft
                    : padLeft +
                      (idx / Math.max(count - 1, 1)) * plotWidth -
                      colWidth / 2;
                return (
                  <rect
                    key={row.date}
                    x={Math.max(padLeft, x)}
                    y={padTop}
                    width={count === 1 ? plotWidth : colWidth}
                    height={plotHeight}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoverIndex(idx)}
                    onClick={() => setHoverIndex(idx)}
                  />
                );
              })}
            </svg>
          )}
        </div>

        {/* Bottom Quick Insight Footer (Peak Day + Daily Average + Hint) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle/50 text-[11px] text-content-secondary">
          <div className="flex flex-wrap items-center gap-4">
            {peakDay && (
              <div className="inline-flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{isAr ? 'أعلى يوم أداءً:' : 'Peak Day:'}</span>
                <bdi dir="ltr" className="font-mono font-bold text-content-primary">
                  {peakDay.date}
                </bdi>
                <bdi dir="ltr" className="font-mono font-extrabold text-emerald-400">
                  (
                  {activeMetricsList[0].isCurrency
                    ? formatUsdFull(activeMetricsList[0].getValue(peakDay))
                    : activeMetricsList[0].getValue(peakDay).toLocaleString('en-US')}
                  )
                </bdi>
              </div>
            )}

            <div className="inline-flex items-center gap-1.5">
              <span>{isAr ? 'المتوسط اليومي:' : 'Daily Average:'}</span>
              <bdi dir="ltr" className="font-mono font-bold text-amber-400">
                {activeMetricsList[0].isCurrency
                  ? formatUsdFull(avgDailyPrimary)
                  : avgDailyPrimary.toLocaleString('en-US')}
              </bdi>
            </div>
          </div>

          <span>
            {isAr
              ? '💡 مرر المؤشر فوق الرسم البياني لاستعراض أرقام كل يوم، أو انقر على البطاقات أعلاه لإظهار/إخفاء الخطوط.'
              : '💡 Hover over the line chart to inspect any day, or click the metric pills above to toggle lines.'}
          </span>
        </div>
      </div>
      </AdminAnimatedContent>
    </div>
  );
}
