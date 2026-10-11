'use client';

import React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { ShieldCheck, Download, Award, Users, FileCheck, HelpCircle } from 'lucide-react';
import { WinnerKycCard } from '@/components/compliance/WinnerKycCard';
import { usePublicLandingCms } from '@/hooks/admin/useAdminCms';

export interface FaqAccordionProps {
  className?: string;
  kycSlot?: React.ReactNode;
}

export function FaqAccordion({ className = '', kycSlot }: FaqAccordionProps) {
  const t = useTranslations('faq');
  const locale = useLocale();
  const isAr = locale === 'ar';

  const { data: cmsData } = usePublicLandingCms();
  const faqCms = cmsData?.sections?.referral_faq;

  // Visibility guard
  if (faqCms?.is_visible === false) {
    return null;
  }

  const renderedKycSlot = kycSlot !== undefined ? kycSlot : <WinnerKycCard variant="embedded" />;

  const categories = [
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
    {
      id: 'downloads',
      title: t('categoryDownloads'),
      icon: Download,
      items: [
        {
          id: 'faq-downloads-1',
          question: t('q_downloads_1'),
          answer: t('a_downloads_1'),
        },
      ],
    },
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
    {
      id: 'referral',
      title: (isAr ? faqCms?.title_ar : faqCms?.title_en) || t('categoryReferral'),
      icon: Users,
      items: (faqCms?.items && faqCms.items.length > 0)
        ? faqCms.items.map((item) => ({
            id: item.id,
            question: (isAr ? item.question_ar : item.question_en) || item.question_ar || item.question_en || '',
            answer: (isAr ? item.answer_ar : item.answer_en) || item.answer_ar || item.answer_en || '',
          }))
        : [
            {
              id: 'faq-referral-1',
              question: t('q_referral_1'),
              answer: t('a_referral_1'),
            },
          ],
    },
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
  ];

  const defaultValues = [
    'faq-model-1',
    'faq-downloads-1',
    'faq-draws-1',
    'faq-referral-1',
    'faq-kyc-1',
  ];

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className={`scroll-mt-20 sm:scroll-mt-24 space-y-8 my-16 ${className}`}
    >
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/25 shadow-xs backdrop-blur-md">
          <HelpCircle className="w-3.5 h-3.5 text-primary" />
          <span>{isAr ? 'الأسئلة الشائعة والضمانات القانونية' : 'FAQ & Legal Guarantees'}</span>
        </div>
        <h2
          id="faq-heading"
          className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-content-primary"
        >
          {t('heading')}
        </h2>
        <p className="text-sm sm:text-base text-content-secondary leading-relaxed max-w-2xl mx-auto">
          {t('subheading')}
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
                className="rounded-2xl border border-border-subtle hover:border-primary/30 bg-surface-primary shadow-sm overflow-hidden transition-all duration-200"
              >
                {/* Category Header */}
                <div className="flex items-center gap-3 px-6 py-4 bg-surface-secondary/70 border-b border-border-subtle/80">
                  <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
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
      </div>
    </section>
  );
}
