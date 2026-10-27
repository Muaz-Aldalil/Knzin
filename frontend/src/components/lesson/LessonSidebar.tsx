'use client';

import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import {
  ArrowRight,
  Lock,
  Ticket,
  Sparkles,
  Layers,
} from 'lucide-react';
import { ProgressBar } from '@/components/ui/progress-bar';
import { StatusIndicator } from '@/components/ui/status-indicator';

export interface SidebarPartItem {
  id: string;
  part_number: number;
  title: string;
  promotional_tickets?: number;
  isUnlocked: boolean;
  isCompleted?: boolean;
}

interface LessonSidebarProps {
  courseTitle: string;
  courseSlug: string;
  parts: SidebarPartItem[];
  activePartNumber: number;
  bundlePriceCents: number;
  bundlePromotionalTickets: number;
  onBuyBundle: () => void;
  isBundleEnrolled?: boolean;
}

export function LessonSidebar({
  courseTitle,
  courseSlug,
  parts,
  activePartNumber,
  bundlePriceCents,
  bundlePromotionalTickets,
  onBuyBundle,
  isBundleEnrolled = false,
}: LessonSidebarProps) {
  const locale = useLocale();

  const completedCount = parts.filter((p) => p.isCompleted).length;
  const percentComplete = Math.round((completedCount / (parts.length || 1)) * 100);

  return (
    <aside className="w-full lg:w-80 shrink-0 space-y-5">
      {/* Back to course link */}
      <div>
        <Link
          href={`/courses/${courseSlug}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-content-secondary hover:text-primary transition-colors"
        >
          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180" />
          <span>{locale === 'ar' ? 'العودة لصفحة الدورة' : 'Back to course page'}</span>
        </Link>
      </div>

      {/* Course Overview Card & Progress Track */}
      <div className="p-4 rounded-2xl bg-surface border border-border-subtle shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <div className="text-primary flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-xs font-black text-content-primary truncate">
              {courseTitle}
            </h3>
            <span className="text-[11px] text-content-muted">
              {parts.length || 6} {locale === 'ar' ? 'أجزاء مهنية' : 'Parts'}
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-content-secondary font-semibold tabular-nums">
            <span>{locale === 'ar' ? 'التقدم الإجمالي' : 'Overall Progress'}</span>
            <span>{percentComplete}%</span>
          </div>
          <ProgressBar value={percentComplete} size="sm" />
        </div>
      </div>

      {/* Curriculum Parts Tree */}
      <div className="rounded-2xl bg-surface border border-border-subtle overflow-hidden shadow-2xs divide-y divide-border-subtle">
        <div className="p-3.5 bg-surface-secondary/50 flex items-center justify-between">
          <span className="text-xs font-extrabold text-content-primary">
            {locale === 'ar' ? 'فهرس الأجزاء' : 'Curriculum Parts'}
          </span>
          <span className="text-[11px] font-bold text-content-muted tabular-nums">
            {parts.length} {locale === 'ar' ? 'أجزاء' : 'parts'}
          </span>
        </div>

        <div className="p-2 space-y-1 max-h-[460px] overflow-y-auto">
          {parts.map((part) => {
            const isActive = part.part_number === activePartNumber;

            let status: 'now-playing' | 'completed' | 'in-progress' | 'locked' = 'locked';
            if (isActive) {
              status = 'now-playing';
            } else if (part.isCompleted) {
              status = 'completed';
            } else if (part.isUnlocked) {
              status = 'in-progress';
            }

            return (
              <Link
                key={part.id}
                href={`/courses/${courseSlug}/learn?part=${part.part_number}` as any}
                data-testid={`sidebar-part-link-${part.part_number}`}
                className={`flex items-center justify-between p-3 rounded-xl transition-all text-start group ${
                  isActive
                    ? 'bg-surface-secondary'
                    : 'hover:bg-surface-secondary/60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <StatusIndicator status={status} showIconOnly />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[11px] font-black tabular-nums ${
                          isActive ? 'text-primary' : 'text-content-muted'
                        }`}
                      >
                        {part.part_number}.0
                      </span>
                      <h4
                        className={`text-xs font-bold truncate ${
                          isActive
                            ? 'text-primary'
                            : 'text-content-primary'
                        }`}
                      >
                        {part.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2 mt-0.5 text-[10px] text-content-muted font-medium tabular-nums">
                      <span>{locale === 'ar' ? `الجزء ${part.part_number}` : `Part ${part.part_number}`}</span>
                      {part.promotional_tickets ? (
                        <span className="text-brand-gold font-bold">
                          • {part.promotional_tickets} {locale === 'ar' ? 'تذكرة' : 'ticket'}
                        </span>
                      ) : null}
                      {isActive && (
                        <span className="text-primary font-bold">
                          • {locale === 'ar' ? 'الآن' : 'Playing'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {!part.isUnlocked && !isActive && (
                  <span className="text-content-muted shrink-0">
                    <Lock className="w-3.5 h-3.5" />
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Bundle Upsell Card in Sidebar — Hidden when Full Bundle is already owned */}
      {!isBundleEnrolled && (
        <div
          data-testid="lesson-sidebar-bundle-upsell"
          className="p-4 rounded-2xl bg-surface border border-border-subtle text-content-primary shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-primary uppercase tracking-wide">
              {locale === 'ar' ? 'باقة الدورة كاملة' : 'Full Course Bundle'}
            </span>
            <span className="text-brand-gold text-[10px] font-black flex items-center gap-1 tabular-nums">
              <Ticket className="w-3 h-3" />
              <span>{bundlePromotionalTickets} {locale === 'ar' ? 'تذاكر' : 'tickets'}</span>
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <bdi dir="ltr" className="text-xl font-black text-content-primary font-mono">
                ${(bundlePriceCents / 100).toFixed(2)} USD
              </bdi>
            </div>
            <p className="text-[11px] text-content-secondary mt-1 leading-snug">
              {locale === 'ar'
                ? `افتح جميع أجزاء الدورة واحصل على ${bundlePromotionalTickets} تذاكر سحب مرفقة`
                : `Unlock all course parts and receive ${bundlePromotionalTickets} included promotional raffle tickets`}
            </p>
          </div>

          <button
            type="button"
            onClick={onBuyBundle}
            className="w-full py-2.5 px-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-black shadow-2xs transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>
              {locale === 'ar'
                ? `شراء الباقة بـ $${(bundlePriceCents / 100).toFixed(0)}`
                : `Get Bundle for $${(bundlePriceCents / 100).toFixed(0)}`}
            </span>
          </button>
        </div>
      )}
    </aside>
  );
}
