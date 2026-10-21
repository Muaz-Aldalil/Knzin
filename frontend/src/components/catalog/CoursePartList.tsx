'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { PlayCircle, Clock, Ticket, Lock, BookOpen } from 'lucide-react';
import { CheckoutItemData } from '@/components/checkout/CheckoutBottomSheet';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';

export interface CoursePartData {
  id: string;
  part_number: number;
  title_ar: string;
  title_en: string;
  syllabus_ar: string;
  syllabus_en: string;
  part_price_cents: number;
  part_promotional_tickets: number;
  display_price_label: string;
  resource_types: string[];
  duration_minutes: number;
  is_free?: boolean;
  video_url?: string | null;
  audio_url?: string | null;
  audio_duration_seconds?: number | null;
  pdf_url?: string | null;
  pdf_page_count?: number | null;
  pdf_title_ar?: string | null;
  pdf_title_en?: string | null;
  has_video?: boolean;
  has_audio?: boolean;
  has_pdf?: boolean;
}

interface CoursePartListProps {
  courseId: string;
  courseTitle: string;
  courseSlug?: string;
  parts: CoursePartData[];
  onSelectPart: (item: CheckoutItemData) => void;
  isCourseEnrolled?: boolean;
  ownedPartIds?: string[];
  ownedPartNumbers?: number[];
  resumePartNumber?: number;
}

export default function CoursePartList({
  courseId,
  courseTitle,
  courseSlug,
  parts,
  onSelectPart,
  isCourseEnrolled = false,
  ownedPartIds = [],
  ownedPartNumbers = [],
  resumePartNumber,
}: CoursePartListProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const t = useTranslations('catalog');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
        <div>
          <h3 className="text-lg font-black text-content-primary flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            <span>{t('partsTitle')}</span>
          </h3>
          <p className="text-xs text-content-secondary mt-0.5">
            {isRtl
              ? 'مخطط المنهاج التطبيقي مقسم لأجزاء مركزة (ملفات PDF + ملخصات صوتية)'
              : 'Practical curriculum divided into focused modular parts (PDFs + Audio Summaries)'}
          </p>
        </div>
        <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs text-content-muted font-bold tabular-nums">
          {parts.length} {isRtl ? 'أجزاء تطبيقية' : 'Training Parts'}
        </span>
      </div>

      {/* Vertex-style Timeline Curriculum with shadcn Accordion */}
      <div className="relative rounded-2xl border border-border-subtle bg-surface shadow-sm overflow-hidden divide-y divide-border-subtle">
        <Accordion type="multiple" defaultValue={['part-1']} className="w-full">
          {parts.map((part) => {
            const partTitle = isRtl ? part.title_ar : part.title_en;
            const syllabus = isRtl ? part.syllabus_ar : part.syllabus_en;
            const isFirstFree = part.is_free !== undefined ? part.is_free : (part.part_number === 1);
            const isOwnedPart =
              isCourseEnrolled ||
              ownedPartIds.includes(part.id) ||
              ownedPartNumbers.includes(part.part_number);
            const isPartAccessible = isOwnedPart || isFirstFree;
            const isResumedPart = resumePartNumber !== undefined && resumePartNumber === part.part_number;
            const lessonHref = `/courses/${courseSlug || 'course'}/learn?part=${part.part_number}`;

            return (
              <AccordionItem
                key={part.id}
                value={`part-${part.part_number}`}
                className="border-b border-border-subtle last:border-b-0 hover:bg-surface-secondary/20 transition-colors"
              >
                <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left: Timeline Node & Title */}
                  <div className="flex items-start gap-4 flex-1">
                    {/* Node circle on neutral dark surface per Law 2 */}
                    <div className="relative flex flex-col items-center shrink-0">
                      <span
                        className={`flex size-9 items-center justify-center rounded-xl text-xs font-black font-mono tabular-nums bg-surface-secondary ${
                          isPartAccessible
                            ? 'text-emerald-400'
                            : 'text-content-secondary'
                        }`}
                      >
                        {part.part_number}
                      </span>
                    </div>

                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        {isPartAccessible ? (
                          <span className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-emerald-400 font-semibold text-[11px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                            <span>
                              {isOwnedPart
                                ? (isRtl ? 'متاح للدراسة' : 'Unlocked')
                                : (isRtl ? 'معاينة مفتوحة' : 'Free Preview')}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] font-medium text-content-muted">
                            <Lock className="w-3 h-3 text-content-muted shrink-0" />
                            <span>{isRtl ? `الجزء ${part.part_number}` : `Part ${part.part_number}`}</span>
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] font-mono text-content-muted tabular-nums">
                          <Clock className="w-3 h-3" />
                          <span>{part.duration_minutes} {isRtl ? 'دقيقة' : 'min'}</span>
                        </span>

                        {!isFirstFree && (
                          <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] font-bold text-brand-gold tabular-nums">
                            <Ticket className="w-3 h-3" />
                            <span>{part.part_promotional_tickets} {isRtl ? 'تذكرة سحب مرفقة' : 'Included Ticket'}</span>
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm sm:text-base font-bold text-content-primary leading-snug">
                        {partTitle}
                      </h4>
                    </div>
                  </div>

                  {/* Right: Actions & USD-Only Pricing */}
                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border-subtle">
                    {isPartAccessible ? (
                      <Link
                        href={lessonHref as any}
                        data-testid={`start-part-btn-${part.part_number}`}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5"
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>
                          {isResumedPart
                            ? (isRtl ? 'متابعة الدرس' : 'Continue Lesson')
                            : (isRtl ? 'بدء الدرس' : 'Start Lesson')}
                        </span>
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className="text-start md:text-end">
                          <bdi dir="ltr" className="text-sm sm:text-base font-extrabold text-content-primary font-mono tabular-nums block">
                            ${(part.part_price_cents / 100).toFixed(2)}
                          </bdi>
                        </div>

                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          data-testid={`buy-part-btn-${part.part_number}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectPart({
                              courseId,
                              courseTitle,
                              itemType: 'part',
                              partId: part.id,
                              partNumber: part.part_number,
                              partTitle,
                              priceCents: part.part_price_cents,
                              promotionalTickets: part.part_promotional_tickets,
                              displayPriceLabel: `$${(part.part_price_cents / 100).toFixed(2)}`,
                            });
                          }}
                          className="font-bold text-xs rounded-lg"
                        >
                          {isRtl ? 'فتح الجزء ($2.00)' : 'Unlock ($2.00)'}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Collapsible Syllabus Details via Accordion */}
                <AccordionTrigger className="px-5 py-2 text-xs font-semibold text-content-secondary hover:text-content-primary hover:bg-transparent">
                  <span>{isRtl ? 'تفاصيل المحاور والملفات المرفقة' : 'View Syllabus & Included Files'}</span>
                </AccordionTrigger>
                <AccordionContent className="px-5 pb-4 text-xs sm:text-sm text-content-secondary leading-relaxed bg-surface-secondary/50 rounded-xl mx-4 mb-3">
                  <p className="font-medium pt-2">{syllabus}</p>
                  <div className="mt-3 flex items-center gap-3 flex-wrap text-[11px] text-content-muted">
                    <span className="font-bold text-content-primary">{isRtl ? 'المحتوى المرفق:' : 'Included:'}</span>
                    <span className="inline-flex items-center bg-transparent border-0 p-0 text-content-secondary">
                      {isRtl ? '• دليل تطبيقي (PDF)' : '• Practical Guide (PDF)'}
                    </span>
                    <span className="inline-flex items-center bg-transparent border-0 p-0 text-content-secondary">
                      {isRtl ? '• ملخص صوتي مركّز (MP3)' : '• Audio Summary (MP3)'}
                    </span>
                    <span className="inline-flex items-center bg-transparent border-0 p-0 text-brand-gold font-semibold">
                      {isRtl ? '• تذكرة سحب مرفقة' : '• Included Draw Ticket'}
                    </span>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>
    </div>
  );
}
