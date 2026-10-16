'use client';

import React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useSiteWideCms } from '@/hooks/admin/useAdminCms';
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
  ResponsiveModalBody,
} from '@/components/ui/responsive-modal';
import { BookOpen, Ticket, Trophy, Sparkles, Users } from 'lucide-react';
import { useTour } from '@/components/tour/TourProvider';

interface HowItWorksModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const HowItWorksModal: React.FC<HowItWorksModalProps> = ({
  open,
  onOpenChange,
}) => {
  const { startTour } = useTour();
  const t = useTranslations('howItWorks');
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { data: cmsData } = useSiteWideCms();
  const siteShell = cmsData?.sections?.site_shell;

  const defaultStepIcons = [BookOpen, Ticket, Trophy, Users];
  const stepColors = [
    'text-primary',
    'text-brand-gold',
    'text-amber-400',
    'text-emerald-400',
  ];

  const modalTitle =
    (isAr ? siteShell?.how_it_works_title_ar : siteShell?.how_it_works_title_en) ||
    t('title');

  const modalSubtitle =
    (isAr ? siteShell?.how_it_works_subtitle_ar : siteShell?.how_it_works_subtitle_en) ||
    t('subtitle');

  const steps = [
    {
      step: 1,
      icon: BookOpen,
      title: t('step1_title'),
      desc: t('step1_desc'),
      badge: t('step1_badge'),
      accentColor: stepColors[0],
    },
    {
      step: 2,
      icon: Ticket,
      title: t('step2_title'),
      desc: t('step2_desc'),
      badge: t('step2_badge'),
      accentColor: stepColors[1],
    },
    {
      step: 3,
      icon: Trophy,
      title: t('step3_title'),
      desc: t('step3_desc'),
      badge: t('step3_badge'),
      accentColor: stepColors[2],
    },
    {
      step: 4,
      icon: Users,
      title: isAr ? '4. شارك واكسب 40% كاش فوري' : '4. Share & Earn 40% Instant Cash',
      desc: isAr
        ? 'اكسب 40% عمولة نقدية فورية على كل عملية شراء عبر رابطك (0.80$ للجزء أو 4.00$ للباقة) + تذكرة سحب إضافية لكل 3 تسجيلات مؤكدة!'
        : 'Earn 40% instant cash commission on every purchase via your link ($0.80 per part or $4.00 per bundle) + 1 bonus draw ticket for every 3 verified signups!',
      badge: isAr ? '40% عمولة فورية' : '40% Instant Cash',
      accentColor: stepColors[3],
    },
  ];

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent
        className="sm:max-w-2xl bg-surface border-border-subtle p-0 sm:p-8 sm:rounded-2xl shadow-2xl"
        id="how-it-works-dialog"
      >
        <ResponsiveModalHeader className="space-y-2 text-start">
          <ResponsiveModalTitle
            id="how-it-works-title"
            className="text-xl sm:text-2xl font-bold text-content-primary flex items-center gap-2"
          >
            <BookOpen className="hidden sm:inline-flex h-6 w-6 text-primary shrink-0" />
            {modalTitle}
          </ResponsiveModalTitle>
          <ResponsiveModalDescription className="text-sm text-content-muted">
            {modalSubtitle}
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>

        <ResponsiveModalBody>
          <div className="mt-2 sm:mt-4 space-y-3">
            {steps.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="relative">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary transition-colors">
                    <div
                      className={`hidden sm:flex shrink-0 items-center justify-center ${item.accentColor}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h4 className="font-semibold text-content-primary text-base">
                          {item.title}
                        </h4>
                        <span className={`inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-bold ${item.accentColor}`}>
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-content-muted leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                startTour('public');
              }}
              data-testid="how-it-works-start-tour"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-primary transition-all cursor-pointer active:scale-[0.98]"
            >
              <Sparkles className="w-4 h-4 text-brand-gold" />
              <span>{isAr ? 'بدء الجولة التفاعلية على الموقع' : 'Start Interactive Tour on Site'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="w-full sm:w-auto px-6 py-2.5 text-xs sm:text-sm font-medium rounded-xl bg-surface-secondary hover:bg-surface-elevated text-content-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40 active:scale-[0.98]"
            >
              {t('close')}
            </button>
          </div>
        </ResponsiveModalBody>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
};
