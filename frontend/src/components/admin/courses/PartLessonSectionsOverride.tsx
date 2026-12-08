'use client';

/**
 * Purpose: Collapsible Per-Part override panel allowing Admin to toggle (Inherit/Show/Hide) or customize
 *          Summary, Examination List, Attached Files & Charts, and Tasks & Notes specifically for one CoursePart.
 * Reused In: frontend/src/app/[locale]/admin/courses/[id]/page.tsx (Edit Part modal).
 * Key Inputs: isAr, value (PartLessonSections | null), onChange(next), feedback callbacks.
 */

import React, { useState, useRef } from 'react';
import {
  Sliders,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Plus,
  Trash2,
  Upload,
  ImageIcon,
  Loader2,
} from 'lucide-react';
import { uploadAdminPdf, uploadAdminImage, validateLocalImageFile } from '@/lib/api/media';
import type {
  CourseAttachmentItem,
  ExaminationChecklistItem,
  PartLessonSections,
} from '@/types/course-sections';

type TriState = 'inherit' | 'show' | 'hide';

function toTriState(val: boolean | null | undefined): TriState {
  if (val === true) return 'show';
  if (val === false) return 'hide';
  return 'inherit';
}

function fromTriState(mode: TriState): boolean | null {
  if (mode === 'show') return true;
  if (mode === 'hide') return false;
  return null;
}

interface PartLessonSectionsOverrideProps {
  isAr: boolean;
  value: PartLessonSections | null;
  onChange: (next: PartLessonSections | null) => void;
  onNotifySuccess: (msg: string) => void;
  onNotifyWarning: (msg: string) => void;
  onNotifyError: (err: unknown, fallback: string) => void;
}

function TriStateBar({
  label,
  value,
  onChange,
  isAr,
  testIdPrefix,
}: {
  label: string;
  value: TriState;
  onChange: (v: TriState) => void;
  isAr: boolean;
  testIdPrefix: string;
}) {
  return (
    <div className="flex items-center justify-between flex-wrap gap-2">
      <span className="text-xs font-bold text-content-primary">{label}</span>
      <div className="inline-flex rounded-lg bg-surface-card border border-border-subtle p-0.5 text-[11px] font-bold">
        {(['inherit', 'show', 'hide'] as const).map((opt) => (
          <button
            key={opt}
            type="button"
            data-testid={`${testIdPrefix}-${opt}`}
            onClick={() => onChange(opt)}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              value === opt ? 'bg-primary text-white' : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            {opt === 'inherit'
              ? isAr
                ? 'افتراضي الدورة'
                : 'Inherit'
              : opt === 'show'
                ? isAr
                  ? 'إظهار'
                  : 'Show'
                : isAr
                  ? 'إخفاء'
                  : 'Hide'}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PartLessonSectionsOverride({
  isAr,
  value,
  onChange,
  onNotifySuccess,
  onNotifyWarning,
  onNotifyError,
}: PartLessonSectionsOverrideProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const pdfRef = useRef<HTMLInputElement | null>(null);
  const imgRef = useRef<HTMLInputElement | null>(null);

  const current: PartLessonSections = value ?? {};
  const hasAnyOverride =
    value !== null &&
    Object.values(value).some((v) => v !== null && v !== undefined && (!Array.isArray(v) || v.length > 0));

  const patch = (updates: Partial<PartLessonSections>) => {
    onChange({ ...current, ...updates });
  };

  const handleUpload = async (file: File, kind: 'pdf' | 'chart') => {
    if (kind === 'chart') {
      const check = validateLocalImageFile(file, isAr);
      if (!check.valid) {
        onNotifyWarning(check.error || (isAr ? 'ملف صورة غير صالح.' : 'Invalid image file.'));
        return;
      }
    }
    setIsUploading(true);
    try {
      const url =
        kind === 'pdf'
          ? (await uploadAdminPdf(file))?.relative_url || ''
          : (await uploadAdminImage(file, 'courses'))?.url || '';
      if (url) {
        const base = file.name.replace(/\.[^/.]+$/, '');
        const size =
          file.size >= 1024 * 1024
            ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
            : `${Math.max(1, Math.round(file.size / 1024))} KB`;
        const nextList: CourseAttachmentItem[] = [
          ...(Array.isArray(current.resources) ? current.resources : []),
          {
            id: `p_att_${Date.now().toString(36)}`,
            title_ar: base,
            title_en: base,
            type: kind,
            url,
            size,
          },
        ];
        patch({ resources: nextList, resources_enabled: true });
        onNotifySuccess(isAr ? 'تم إرفاق الملف لهذا الجزء بنجاح.' : 'File attached to this part.');
      }
    } catch (err) {
      onNotifyError(err, isAr ? 'تعذّر رفع الملف المرفق.' : 'Failed to upload attachment.');
    } finally {
      setIsUploading(false);
      if (pdfRef.current) pdfRef.current.value = '';
      if (imgRef.current) imgRef.current.value = '';
    }
  };

  const checklistItems: ExaminationChecklistItem[] = Array.isArray(current.checklist_items)
    ? current.checklist_items
    : [];
  const resources: CourseAttachmentItem[] = Array.isArray(current.resources) ? current.resources : [];

  return (
    <div className="p-4 bg-surface-elevated/30 border border-border-subtle rounded-xl space-y-3">
      <button
        type="button"
        data-testid="toggle-part-sections-override-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 text-start cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Sliders className="w-4 h-4 text-primary shrink-0" />
          <div className="min-w-0">
            <span className="text-xs font-bold text-content-primary block">
              {isAr ? 'تخصيص أقسام هذا الجزء (الملخص / الفحص / المرفقات / الملاحظات)' : 'Customize Lesson Sections for This Part'}
            </span>
            <span className="text-[11px] text-content-muted block">
              {hasAnyOverride
                ? isAr
                  ? 'يوجد تخصيص خاص لهذا الجزء (يتجاوز الإعدادات الافتراضية للدورة)'
                  : 'Custom per-part overrides active'
                : isAr
                  ? 'يرث إعدادات الدورة الافتراضية حالياً'
                  : 'Currently inheriting course defaults'}
            </span>
          </div>
        </div>
        {isOpen ? <ChevronUp className="w-4 h-4 text-content-muted" /> : <ChevronDown className="w-4 h-4 text-content-muted" />}
      </button>

      {isOpen && (
        <div className="space-y-4 pt-3 border-t border-border-subtle">
          {hasAnyOverride && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onChange(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-card border border-border-subtle text-[11px] font-bold text-content-secondary hover:text-content-primary cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isAr ? 'إعادة لضبط الدورة الافتراضي' : 'Reset to Course Defaults'}</span>
              </button>
            </div>
          )}

          {/* 1. Summary Override */}
          <div className="space-y-2 p-3 rounded-lg bg-surface-card border border-border-subtle">
            <TriStateBar
              label={isAr ? '1. ملخص هذا الجزء التدريبي' : '1. Training Part Summary'}
              value={toTriState(current.summary_enabled)}
              onChange={(m) => patch({ summary_enabled: fromTriState(m) })}
              isAr={isAr}
              testIdPrefix="part-summary-vis"
            />
            {current.summary_enabled !== false && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <textarea
                  rows={2}
                  value={current.summary_ar ?? ''}
                  onChange={(e) => patch({ summary_ar: e.target.value || null })}
                  placeholder={isAr ? 'ملخص مخصص لهذا الجزء (عربي — اختياري)' : 'Custom summary (AR — optional)'}
                  className="w-full px-2.5 py-1.5 bg-surface-elevated border border-border-subtle rounded-lg text-xs text-content-primary"
                />
                <textarea
                  rows={2}
                  value={current.summary_en ?? ''}
                  onChange={(e) => patch({ summary_en: e.target.value || null })}
                  placeholder="Custom summary (EN — optional)"
                  className="w-full px-2.5 py-1.5 bg-surface-elevated border border-border-subtle rounded-lg text-xs text-content-primary"
                />
              </div>
            )}
          </div>

          {/* 2. Examination List Override */}
          <div className="space-y-2 p-3 rounded-lg bg-surface-card border border-border-subtle">
            <TriStateBar
              label={isAr ? '2. قائمة الفحص المهني' : '2. Professional Examination List'}
              value={toTriState(current.checklist_enabled)}
              onChange={(m) => patch({ checklist_enabled: fromTriState(m) })}
              isAr={isAr}
              testIdPrefix="part-checklist-vis"
            />
            {current.checklist_enabled !== false && (
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      checklist_items: [
                        ...checklistItems,
                        { title_ar: '', title_en: '', desc_ar: '', desc_en: '' },
                      ],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-surface-elevated border border-border-subtle text-[11px] font-bold text-primary inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{isAr ? 'إضافة بند فحص خاص بهذا الجزء' : 'Add Part Checklist Item'}</span>
                </button>
                {checklistItems.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 items-start">
                    <input
                      type="text"
                      value={item.title_ar}
                      onChange={(e) =>
                        patch({
                          checklist_items: checklistItems.map((r, i) =>
                            i === idx ? { ...r, title_ar: e.target.value } : r
                          ),
                        })
                      }
                      placeholder={isAr ? 'عنوان البند (عربي)' : 'Title (AR)'}
                      className="w-full px-2.5 py-1.5 bg-surface-elevated border border-border-subtle rounded-lg text-xs text-content-primary"
                    />
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={item.title_en}
                        onChange={(e) =>
                          patch({
                            checklist_items: checklistItems.map((r, i) =>
                              i === idx ? { ...r, title_en: e.target.value } : r
                            ),
                          })
                        }
                        placeholder="Title (EN)"
                        className="w-full px-2.5 py-1.5 bg-surface-elevated border border-border-subtle rounded-lg text-xs text-content-primary"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = checklistItems.filter((_, i) => i !== idx);
                          patch({ checklist_items: next.length > 0 ? next : null });
                        }}
                        className="p-1.5 text-content-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Attached Files & Charts Override */}
          <div className="space-y-2 p-3 rounded-lg bg-surface-card border border-border-subtle">
            <TriStateBar
              label={isAr ? '3. الملفات والمخططات الملحقة' : '3. Attached Files & Charts'}
              value={toTriState(current.resources_enabled)}
              onChange={(m) => patch({ resources_enabled: fromTriState(m) })}
              isAr={isAr}
              testIdPrefix="part-resources-vis"
            />
            {current.resources_enabled !== false && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    ref={pdfRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => e.target.files?.[0] && void handleUpload(e.target.files[0], 'pdf')}
                    className="hidden"
                  />
                  <input
                    ref={imgRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => e.target.files?.[0] && void handleUpload(e.target.files[0], 'chart')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => pdfRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-surface-elevated border border-border-subtle text-[11px] font-bold text-primary inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {isUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                    <span>{isAr ? 'إرفاق PDF' : 'Attach PDF'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => imgRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-surface-elevated border border-border-subtle text-[11px] font-bold text-primary inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {isUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <ImageIcon className="w-3 h-3" />}
                    <span>{isAr ? 'إرفاق مخطط / صورة' : 'Attach Chart / Image'}</span>
                  </button>
                </div>
                {resources.map((res, idx) => (
                  <div key={res.id || idx} className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 items-center">
                    <input
                      type="text"
                      value={res.title_ar}
                      onChange={(e) =>
                        patch({
                          resources: resources.map((r, i) =>
                            i === idx ? { ...r, title_ar: e.target.value } : r
                          ),
                        })
                      }
                      placeholder={isAr ? 'عنوان الملف (عربي)' : 'Title (AR)'}
                      className="w-full px-2.5 py-1.5 bg-surface-elevated border border-border-subtle rounded-lg text-xs text-content-primary"
                    />
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={res.title_en}
                        onChange={(e) =>
                          patch({
                            resources: resources.map((r, i) =>
                              i === idx ? { ...r, title_en: e.target.value } : r
                            ),
                          })
                        }
                        placeholder="Title (EN)"
                        className="w-full px-2.5 py-1.5 bg-surface-elevated border border-border-subtle rounded-lg text-xs text-content-primary"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = resources.filter((_, i) => i !== idx);
                          patch({ resources: next.length > 0 ? next : null });
                        }}
                        className="p-1.5 text-content-muted hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 4. Tasks & Notes Override */}
          <div className="space-y-2 p-3 rounded-lg bg-surface-card border border-border-subtle">
            <TriStateBar
              label={isAr ? '4. ملاحظاتي ومهامي' : '4. Tasks & Notes'}
              value={toTriState(current.notes_enabled)}
              onChange={(m) => patch({ notes_enabled: fromTriState(m) })}
              isAr={isAr}
              testIdPrefix="part-notes-vis"
            />
          </div>
        </div>
      )}
    </div>
  );
}
