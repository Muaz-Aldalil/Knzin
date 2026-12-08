'use client';

/**
 * Purpose: Reusable Admin toggle header and section cards (Examination List, Attached Files & Charts, Tasks & Notes).
 * Reused In: CourseSectionsEditor.tsx (Admin Course Detail Tab 5).
 * Key Inputs: isAr, section enabled state, bilingual titles/items, upload handlers, and state setters.
 */

import React from 'react';
import {
  ClipboardCheck,
  FolderArchive,
  ListTodo,
  Plus,
  Trash2,
  Upload,
  Loader2,
  ImageIcon,
} from 'lucide-react';
import type {
  CourseAttachmentItem,
  ExaminationChecklistItem,
} from '@/types/course-sections';

export function SectionToggleRow({
  id,
  checked,
  onChange,
  icon,
  title,
  subtitle,
  isAr,
}: {
  id: string;
  checked: boolean;
  onChange: (val: boolean) => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  isAr: boolean;
}) {
  return (
    <div className="flex items-start sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="p-2 rounded-xl bg-surface-secondary text-primary shrink-0">{icon}</div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-content-primary">{title}</h3>
          <p className="text-xs text-content-muted mt-0.5">{subtitle}</p>
        </div>
      </div>

      <label className="min-h-11 inline-flex items-center gap-2.5 cursor-pointer shrink-0">
        <span
          className={`text-xs font-bold bg-transparent border-0 p-0 ${
            checked ? 'text-emerald-400' : 'text-content-muted'
          }`}
        >
          {checked ? (isAr ? 'مفعّل' : 'Visible') : isAr ? 'مخفي' : 'Hidden'}
        </span>
        <span className="relative inline-flex items-center">
          <input
            type="checkbox"
            role="switch"
            aria-checked={checked}
            data-testid={id}
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            className="sr-only peer"
          />
          <span className="w-10 h-6 bg-surface-secondary rounded-full border border-border-subtle peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[3px] after:start-[3px] after:w-[18px] after:h-[18px] after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4 rtl:peer-checked:after:-translate-x-4" />
        </span>
      </label>
    </div>
  );
}

function BilingualTitleInputs({
  isAr,
  titleAr,
  onTitleAr,
  titleEn,
  onTitleEn,
  subtitleAr,
  onSubtitleAr,
  subtitleEn,
  onSubtitleEn,
  labelAr,
  labelEn,
}: {
  isAr: boolean;
  titleAr: string;
  onTitleAr: (v: string) => void;
  titleEn: string;
  onTitleEn: (v: string) => void;
  subtitleAr?: string;
  onSubtitleAr?: (v: string) => void;
  subtitleEn?: string;
  onSubtitleEn?: (v: string) => void;
  labelAr: string;
  labelEn: string;
}) {
  const cls = 'w-full px-3 py-2 bg-surface-elevated border border-border-subtle rounded-xl text-xs text-content-primary';
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <input type="text" value={titleAr} onChange={(e) => onTitleAr(e.target.value)} placeholder={isAr ? `${labelAr} (عربي — اختياري)` : `${labelEn} (AR — optional)`} className={cls} />
      <input type="text" value={titleEn} onChange={(e) => onTitleEn(e.target.value)} placeholder={`${labelEn} (EN — optional)`} className={cls} />
      {onSubtitleAr && (
        <input type="text" value={subtitleAr ?? ''} onChange={(e) => onSubtitleAr(e.target.value)} placeholder={isAr ? 'وصف فرعي (عربي — اختياري)' : 'Subtitle (AR — optional)'} className={cls} />
      )}
      {onSubtitleEn && (
        <input type="text" value={subtitleEn ?? ''} onChange={(e) => onSubtitleEn(e.target.value)} placeholder="Subtitle (EN — optional)" className={cls} />
      )}
    </div>
  );
}

export function ExaminationListCard({
  isAr,
  enabled,
  onToggle,
  titleAr,
  onTitleAr,
  titleEn,
  onTitleEn,
  subtitleAr,
  onSubtitleAr,
  subtitleEn,
  onSubtitleEn,
  items,
  setItems,
}: {
  isAr: boolean;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  titleAr: string;
  onTitleAr: (v: string) => void;
  titleEn: string;
  onTitleEn: (v: string) => void;
  subtitleAr: string;
  onSubtitleAr: (v: string) => void;
  subtitleEn: string;
  onSubtitleEn: (v: string) => void;
  items: ExaminationChecklistItem[];
  setItems: React.Dispatch<React.SetStateAction<ExaminationChecklistItem[]>>;
}) {
  return (
    <div className="bg-surface-card border border-border-subtle rounded-2xl p-5 sm:p-6 space-y-4">
      <SectionToggleRow
        id="toggle-section-examination"
        checked={enabled}
        onChange={onToggle}
        icon={<ClipboardCheck className="w-4 h-4" />}
        title={isAr ? 'قائمة الفحص المهني' : 'Professional Examination List'}
        subtitle={
          isAr
            ? 'إظهار أو إخفاء قائمة الفحص والتطبيق العملي وتعديل بنودها.'
            : 'Toggle and customize the interactive practical examination checklist.'
        }
        isAr={isAr}
      />

      {enabled && (
        <div className="space-y-3">
          <BilingualTitleInputs
            isAr={isAr}
            titleAr={titleAr}
            onTitleAr={onTitleAr}
            titleEn={titleEn}
            onTitleEn={onTitleEn}
            subtitleAr={subtitleAr}
            onSubtitleAr={onSubtitleAr}
            subtitleEn={subtitleEn}
            onSubtitleEn={onSubtitleEn}
            labelAr="عنوان التبويب"
            labelEn="Section Title"
          />

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-bold text-content-primary">
              {isAr ? `بنود قائمة الفحص (${items.length})` : `Examination Items (${items.length})`}
            </span>
            <button
              type="button"
              data-testid="add-exam-item-btn"
              onClick={() =>
                setItems((prev) => [...prev, { title_ar: '', title_en: '', desc_ar: '', desc_en: '' }])
              }
              className="px-2.5 py-1 rounded-lg bg-surface-elevated border border-border-subtle text-xs font-bold text-primary inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'إضافة بند فحص' : 'Add Checklist Item'}</span>
            </button>
          </div>

          {items.map((item, idx) => (
            <div key={idx} className="p-3.5 rounded-xl bg-surface-secondary/50 border border-border-subtle space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-primary">
                  {isAr ? `بند #${idx + 1}` : `Item #${idx + 1}`}
                </span>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1 text-content-muted hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      ['title_ar', isAr ? 'عنوان الخطوة (عربي)' : 'Step title (AR)', false],
                      ['title_en', 'Step title (EN)', false],
                      ['desc_ar', isAr ? 'وصف تفصيلي (عربي)' : 'Description (AR)', true],
                      ['desc_en', 'Description (EN)', true],
                    ] as const
                  ).map(([field, placeholder, isTextarea]) => {
                    const handleChange = (val: string) =>
                      setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
                    return isTextarea ? (
                      <textarea
                        key={field}
                        rows={2}
                        value={item[field]}
                        onChange={(e) => handleChange(e.target.value)}
                        placeholder={placeholder}
                        className="w-full px-3 py-1.5 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary"
                      />
                    ) : (
                      <input
                        key={field}
                        type="text"
                        value={item[field]}
                        onChange={(e) => handleChange(e.target.value)}
                        placeholder={placeholder}
                        className="w-full px-3 py-1.5 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary"
                      />
                    );
                  })}
                </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AttachedFilesCard({
  isAr,
  enabled,
  onToggle,
  titleAr,
  onTitleAr,
  titleEn,
  onTitleEn,
  items,
  setItems,
  isUploading,
  pdfInputRef,
  chartImageInputRef,
  onUploadPdf,
  onUploadChart,
}: {
  isAr: boolean;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  titleAr: string;
  onTitleAr: (v: string) => void;
  titleEn: string;
  onTitleEn: (v: string) => void;
  items: CourseAttachmentItem[];
  setItems: React.Dispatch<React.SetStateAction<CourseAttachmentItem[]>>;
  isUploading: boolean;
  pdfInputRef: React.RefObject<HTMLInputElement | null>;
  chartImageInputRef: React.RefObject<HTMLInputElement | null>;
  onUploadPdf: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUploadChart: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="bg-surface-card border border-border-subtle rounded-2xl p-5 sm:p-6 space-y-4">
      <SectionToggleRow
        id="toggle-section-attachments"
        checked={enabled}
        onChange={onToggle}
        icon={<FolderArchive className="w-4 h-4" />}
        title={isAr ? 'الملفات والمخططات الملحقة' : 'Attached Files & Charts'}
        subtitle={
          isAr
            ? 'إظهار أو إخفاء التبويب ورفع ملفات PDF أو مخططات/صور تُعرض داخل المنصة فقط دون تحميل.'
            : 'Show/hide tab and attach PDFs or chart images viewed strictly inline inside KNZiN.'
        }
        isAr={isAr}
      />

      {enabled && (
        <div className="space-y-3">
          <BilingualTitleInputs
            isAr={isAr}
            titleAr={titleAr}
            onTitleAr={onTitleAr}
            titleEn={titleEn}
            onTitleEn={onTitleEn}
            labelAr="عنوان التبويب"
            labelEn="Tab Title"
          />

          <div className="flex items-center gap-2 flex-wrap">
            <input ref={pdfInputRef} type="file" accept="application/pdf,.pdf" onChange={onUploadPdf} className="hidden" />
            <input ref={chartImageInputRef} type="file" accept="image/*" onChange={onUploadChart} className="hidden" />

            <button
              type="button"
              disabled={isUploading}
              onClick={() => pdfInputRef.current?.click()}
              className="min-h-10 px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-xs font-bold text-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{isAr ? 'رفع ملف PDF مرفق' : 'Upload Attached PDF'}</span>
            </button>

            <button
              type="button"
              disabled={isUploading}
              onClick={() => chartImageInputRef.current?.click()}
              className="min-h-10 px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-xs font-bold text-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
              <span>{isAr ? 'رفع مخطط / صورة' : 'Upload Chart / Image'}</span>
            </button>
          </div>

          {items.map((att, idx) => (
            <div key={att.id || idx} className="p-3 rounded-xl bg-surface-secondary/50 border border-border-subtle space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-content-muted truncate" dir="ltr">
                  {(att.type || 'pdf').toUpperCase()} {att.size ? `• ${att.size}` : ''} {att.url ? `• ${att.url}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1 text-content-muted hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    ['title_ar', isAr ? 'اسم الملف بالعربية' : 'File title (AR)'],
                    ['title_en', 'File title (EN)'],
                  ] as const
                ).map(([field, placeholder]) => (
                  <input
                    key={field}
                    type="text"
                    value={att[field]}
                    onChange={(e) =>
                      setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: e.target.value } : row)))
                    }
                    placeholder={placeholder}
                    className="w-full px-3 py-1.5 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TasksNotesCard({
  isAr,
  enabled,
  onToggle,
  titleAr,
  onTitleAr,
  titleEn,
  onTitleEn,
  subtitleAr,
  onSubtitleAr,
  subtitleEn,
  onSubtitleEn,
  promptsAr,
  setPromptsAr,
  promptsEn,
  setPromptsEn,
}: {
  isAr: boolean;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  titleAr: string;
  onTitleAr: (v: string) => void;
  titleEn: string;
  onTitleEn: (v: string) => void;
  subtitleAr: string;
  onSubtitleAr: (v: string) => void;
  subtitleEn: string;
  onSubtitleEn: (v: string) => void;
  promptsAr: string[];
  setPromptsAr: React.Dispatch<React.SetStateAction<string[]>>;
  promptsEn: string[];
  setPromptsEn: React.Dispatch<React.SetStateAction<string[]>>;
}) {
  return (
    <div className="bg-surface-card border border-border-subtle rounded-2xl p-5 sm:p-6 space-y-4">
      <SectionToggleRow
        id="toggle-section-notes"
        checked={enabled}
        onChange={onToggle}
        icon={<ListTodo className="w-4 h-4" />}
        title={isAr ? 'ملاحظاتي ومهامي' : 'Tasks & Notes'}
        subtitle={
          isAr
            ? 'إظهار أو إخفاء تبويب المهام والملاحظات وتخصيص المقترحات السريعة.'
            : 'Show/hide the learner Tasks & Notes tab and edit quick-add prompts.'
        }
        isAr={isAr}
      />

      {enabled && (
        <div className="space-y-3">
          <BilingualTitleInputs
            isAr={isAr}
            titleAr={titleAr}
            onTitleAr={onTitleAr}
            titleEn={titleEn}
            onTitleEn={onTitleEn}
            subtitleAr={subtitleAr}
            onSubtitleAr={onSubtitleAr}
            subtitleEn={subtitleEn}
            onSubtitleEn={onSubtitleEn}
            labelAr="عنوان القسم"
            labelEn="Section Title"
          />

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-content-primary">
              {isAr ? 'مقترحات سريعة للمتدرب (اختياري)' : 'Quick Task Prompts (Optional)'}
            </span>
            <button
              type="button"
              onClick={() => {
                setPromptsAr((p) => [...p, '']);
                setPromptsEn((p) => [...p, '']);
              }}
              className="px-2.5 py-1 rounded-lg bg-surface-elevated border border-border-subtle text-xs font-bold text-primary inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'إضافة مقترح' : 'Add Prompt'}</span>
            </button>
          </div>

          {Array.from({ length: Math.max(promptsAr.length, promptsEn.length) }).map((_, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
              <input
                type="text"
                value={promptsAr[idx] || ''}
                onChange={(e) => {
                  const next = [...promptsAr];
                  next[idx] = e.target.value;
                  setPromptsAr(next);
                }}
                placeholder={isAr ? `مقترح #${idx + 1} (عربي)` : `Prompt #${idx + 1} (AR)`}
                className="w-full px-3 py-1.5 bg-surface-elevated border border-border-subtle rounded-lg text-xs text-content-primary"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={promptsEn[idx] || ''}
                  onChange={(e) => {
                    const next = [...promptsEn];
                    next[idx] = e.target.value;
                    setPromptsEn(next);
                  }}
                  placeholder={`Prompt #${idx + 1} (EN)`}
                  className="w-full px-3 py-1.5 bg-surface-elevated border border-border-subtle rounded-lg text-xs text-content-primary"
                />
                <button
                  type="button"
                  onClick={() => {
                    setPromptsAr((p) => p.filter((_, i) => i !== idx));
                    setPromptsEn((p) => p.filter((_, i) => i !== idx));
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
  );
}
