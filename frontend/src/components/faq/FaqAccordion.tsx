'use client';

import React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { ShieldCheck, BookOpen, Award, Users, FileCheck, HelpCircle } from 'lucide-react';
import { WinnerKycCard } from '@/components/compliance/WinnerKycCard';
import { usePublicLandingCms } from '@/hooks/admin/useAdminCms';
import { useFeatureFlags } from '@/components/layout/FeatureFlagsProvider';

export interface FaqAccordionProps {
  className?: string;
  kycSlot?: React.ReactNode;
}

const DEFAULT_REFERRAL_FAQ_TITLE_AR = 'الأسئلة الشائعة حول برنامج الشراكة الترويجي';
const DEFAULT_REFERRAL_FAQ_TITLE_EN = 'Promotional Referral Program FAQ';

export function FaqAccordion({ className = '', kycSlot }: FaqAccordionProps) {
  const t = useTranslations('faq');
  const locale = useLocale();
  const isAr = locale === 'ar';

  const { data: cmsData } = usePublicLandingCms();
  const faqCms = cmsData?.sections?.referral_faq;
  const legalCms = cmsData?.sections?.legal_compliance;

  // Presentation-level visibility switchboard (hidden-by-default; strict === true).
  const featureFlags = useFeatureFlags();

  // Visibility guard
  if (faqCms?.is_visible === false) {
    return null;
  }

  const renderedKycSlot = kycSlot !== undefined ? kycSlot : <WinnerKycCard variant="embedded" />;

  const customHeadingAr =
    faqCms?.title_ar && faqCms.title_ar !== DEFAULT_REFERRAL_FAQ_TITLE_AR
      ? faqCms.title_ar
      : null;
  const customHeadingEn =
    faqCms?.title_en && faqCms.title_en !== DEFAULT_REFERRAL_FAQ_TITLE_EN
      ? faqCms.title_en
      : null;

  const sectionHeading = (isAr ? customHeadingAr : customHeadingEn) || t('heading');
  const sectionSubheading =
    (isAr ? faqCms?.subtitle_ar : faqCms?.subtitle_en) || t('subheading');
  const sectionBadge =
    (isAr ? faqCms?.badge_ar : faqCms?.badge_en) ||
    (isAr ? 'الأسئلة الشائعة' : 'FAQ');

  const categories = [
    // Ticket/draw/referral economic model — visible only when all three are active
    // (same composition rule as the How-It-Works helper, FR-013).
    ...(featureFlags.tickets && featureFlags.draws_section && featureFlags.referral
      ? [
          {
            id: 'model',
            title: t('categoryModel'),
            icon: ShieldCheck,
            items: [
              {
                id: 'faq-model-1',
                question: t('q_model_1'),
                answer: t('a_model_1'),
              },
              {
                id: 'faq-model-2',
                question: t('q_model_2'),
                answer: t('a_model_2'),
              },
            ],
          },
        ]
      : []),
    {
      id: 'downloads',
      title: t('categoryDownloads'),
      icon: BookOpen,
      items: [
        {
          id: 'faq-downloads-1',
          question: t('q_downloads_1'),
          answer: t('a_downloads_1'),
        },
        {
          id: 'faq-downloads-2',
          question: t('q_downloads_2'),
          answer: t('a_downloads_2'),
        },
        {
          id: 'faq-downloads-3',
          question: t('q_downloads_3'),
          answer: t('a_downloads_3'),
        },
        {
          id: 'faq-downloads-4',
          question: t('q_downloads_4'),
          answer: t('a_downloads_4'),
        },
      ],
    },
    // Draws fairness FAQ — hidden while draws section is deactivated
    ...(featureFlags.draws_section
      ? [
          {
            id: 'draws',
            title: t('categoryDraws'),
            icon: Award,
            items: [
              {
                id: 'faq-draws-1',
                question: t('q_draws_1'),
                answer: t('a_draws_1'),
              },
            ],
          },
        ]
      : []),
    // Referral program FAQ (CMS `referral_faq`) — hidden while referral is deactivated
    ...(featureFlags.referral
      ? [
          {
            id: 'referral',
            title: (isAr ? faqCms?.title_ar : faqCms?.title_en) || t('categoryReferral'),
            icon: Users,
            items:
              faqCms?.items && faqCms.items.length > 0
                ? faqCms.items.map((item) => ({
                    id: item.id,
                    question:
                      (isAr ? item.question_ar : item.question_en) ||
                      item.question_ar ||
                      item.question_en ||
                      '',
                    answer:
                      (isAr ? item.answer_ar : item.answer_en) ||
                      item.answer_ar ||
                      item.answer_en ||
                      '',
                  }))
                : [
                    {
                      id: 'faq-referral-1',
                      question: t('q_referral_1'),
                      answer: t('a_referral_1'),
                    },
                  ],
          },
        ]
      : []),
    // Prize-delivery / identity verification terms — only meaningful while the
    // draws feature is active. The embedded WinnerKycCard renders inside this
    // category, so gating the category hides both.
    ...(featureFlags.draws_section
      ? [
          {
            id: 'kyc',
            title: t('categoryKyc'),
            icon: FileCheck,
            items: [
              {
                id: 'faq-kyc-1',
                question: t('q_kyc_1'),
                answer: t('a_kyc_1'),
              },
            ],
          },
        ]
      : []),
  ];

  const defaultValues = categories.flatMap((category) =>
    category.items.map((item) => item.id)
  );

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className={`scroll-mt-20 sm:scroll-mt-24 space-y-8 my-16 ${className}`}
    >
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
          <HelpCircle className="w-3.5 h-3.5 text-primary" />
          <span>{sectionBadge}</span>
        </div>
        <h2
          id="faq-heading"
          className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-content-primary"
        >
          {sectionHeading}
        </h2>
        <p className="text-sm sm:text-base text-content-secondary leading-relaxed max-w-2xl mx-auto">
          {sectionSubheading}
        </p>
      </div>

      {/* Accordion Categories */}
      <div className="max-w-4xl mx-auto space-y-5">
        <Accordion
          type="multiple"
          defaultValue={defaultValues}
          className="w-full space-y-4"
        >
          {categories.map((category) => {
            const Icon = category.icon;

            return (
              <div
                key={category.id}
                className="rounded-2xl border border-border-subtle hover:border-border bg-surface shadow-xs overflow-hidden transition-all duration-200"
              >
                {/* Category Header */}
                <div className="flex items-center gap-3 px-6 py-4 bg-surface-secondary/70 border-b border-border-subtle/80">
                  <div className="p-1.5 rounded-lg bg-surface text-primary">
                    <Icon className="w-4 h-4 text-primary shrink-0" />
                  </div>
                  <h3 className="font-extrabold text-sm sm:text-base text-content-primary">
                    {category.title}
                  </h3>
                </div>

                {/* Category Questions */}
                <div className="divide-y divide-border-subtle/50">
                  {category.items.map((item) => (
                    <AccordionItem
                      key={item.id}
                      value={item.id}
                      className="border-b-0 px-2 sm:px-4"
                    >
                      <AccordionTrigger className="text-start py-4 px-3 text-sm sm:text-base font-bold text-content-primary hover:text-primary transition-colors hover:no-underline">
                        <span>{item.question}</span>
                      </AccordionTrigger>
                      <AccordionContent className="text-content-secondary text-sm leading-relaxed px-3 pb-5">
                        <bdi className="block">{item.answer}</bdi>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </div>

                {/* Embedded KYC Compliance Highlight */}
                {category.id === 'kyc' && renderedKycSlot && (
                  <div className="p-5 border-t border-border-subtle bg-surface-secondary/40">
                    {renderedKycSlot}
                  </div>
                )}
              </div>
            );
          })}
        </Accordion>

        {/* Legal & Compliance Disclosure Card (CMS-Controlled)
            — every field in this card mentions draw tickets/prizes, so the whole
            card hides while draws are deactivated (locked owner decision 5) */}
        {featureFlags.draws_section && legalCms && legalCms.is_visible !== false && (
          <div
            id="legal"
            data-testid="legal-compliance-card"
            className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-2 text-start"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-primary">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {isAr
                  ? legalCms.consumer_protection_law_ar
                  : legalCms.consumer_protection_law_en}
              </span>
            </div>
            <p className="text-xs text-content-secondary leading-relaxed">
              {isAr ? legalCms.legal_statement_ar : legalCms.legal_statement_en}
            </p>
            {(isAr ? legalCms.kyc_notice_ar : legalCms.kyc_notice_en) && (
              <p className="text-[11px] text-content-muted leading-relaxed pt-1 border-t border-border-subtle/60">
                {isAr ? legalCms.kyc_notice_ar : legalCms.kyc_notice_en}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
