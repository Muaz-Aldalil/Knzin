/**
 * Purpose: Slim collapsible plain-language section guide rendered at the top of every Admin Dashboard page.
 * Reused In: frontend/src/components/admin/AdminShell.tsx (automatically covers all 42 admin routes).
 * Key Props/Inputs: Reads active route via usePathname() and locale via useLocale(); collapsed by default.
 */

'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { useLocale } from 'next-intl';
import { ChevronDown, Info } from 'lucide-react';
import { resolveAdminSectionSummary } from '@/lib/admin/section-summaries';

export function AdminSectionSummary() {
  const pathname = usePathname();
  const locale = useLocale();
  const isAr = locale === 'ar';

  const summary = resolveAdminSectionSummary(pathname);
  // Track which section is currently expanded; navigating to another section automatically collapses it without an effect
  const [openSectionId, setOpenSectionId] = useState<string | null>(null);

  if (!summary) {
    return null;
  }

  const isOpen = openSectionId === summary.id;
  const title = isAr ? summary.titleAr : summary.titleEn;
  const description = isAr ? summary.summaryAr : summary.summaryEn;
  const actions = isAr ? summary.actionsAr : summary.actionsEn;
  const panelId = `admin-section-summary-panel-${summary.id}`;

  return (
    <section
      aria-label={isAr ? `نبذة عن قسم ${title}` : `About ${title}`}
      data-testid="admin-section-summary"
      data-section-id={summary.id}
      className="mb-5 rounded-2xl bg-surface border border-border-subtle transition-colors"
    >
      <button
        type="button"
        onClick={() =>
          setOpenSectionId((prev) => (prev === summary.id ? null : summary.id))
        }
        aria-expanded={isOpen}
        aria-controls={panelId}
        data-testid="admin-section-summary-toggle"
        className="w-full min-h-11 px-4 py-2.5 flex items-center justify-between gap-3 text-start rounded-2xl hover:bg-surface-secondary/60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Info className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-bold text-content-primary shrink-0">
            {isAr ? 'ما وظيفة هذا القسم؟' : 'What does this section do?'}
          </span>
          <span className="hidden sm:inline text-content-muted text-xs" aria-hidden="true">
            •
          </span>
          <span className="hidden sm:inline text-xs font-medium text-content-secondary truncate">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-semibold text-primary">
            {isOpen
              ? isAr
                ? 'إخفاء'
                : 'Hide'
              : isAr
                ? 'عرض الشرح'
                : 'Read guide'}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-primary shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-reduce:transition-none ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </div>
      </button>

      {isOpen && (
        <div
          id={panelId}
          data-testid="admin-section-summary-content"
          className="px-4 pb-4 pt-3 border-t border-border-subtle space-y-3"
        >
          <p className="text-xs font-bold text-content-secondary sm:hidden">
            {title}
          </p>
          <p className="text-xs sm:text-sm text-content-primary leading-relaxed">
            {description}
          </p>

          {actions.length > 0 && (
            <div className="space-y-1.5 pt-0.5">
              <p className="text-xs font-bold text-content-secondary">
                {isAr ? 'ماذا يمكنك فعله هنا:' : 'What you can do here:'}
              </p>
              <ul className="space-y-1.5">
                {actions.map((action, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-content-secondary leading-relaxed"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2"
                      aria-hidden="true"
                    />
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
