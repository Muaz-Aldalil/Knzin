'use client';

/**
 * Purpose: Course-level Admin editor to toggle On/Off and edit bilingual content for all 4 lesson sections:
 *          Training Part Summary defaults, Professional Examination List, Attached Files & Charts, and Tasks & Notes.
 * Reused In: frontend/src/app/[locale]/admin/courses/[id]/page.tsx (Tab 5: Lesson Sections & Controls).
 * Key Inputs: isAr, sectionSettings, isSaving, onSave(nextSettings), feedback callbacks.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Plus,
  Trash2,
  Save,
  Loader2,
  Lightbulb,
} from 'lucide-react';
import { uploadAdminPdf, uploadAdminImage, validateLocalImageFile } from '@/lib/api/media';
import {
  SectionToggleRow,
  ExaminationListCard,
  AttachedFilesCard,
  TasksNotesCard,
} from './CourseSectionsCards';
import type {
  CourseAttachmentItem,
  CourseSectionSettings,
  ExaminationChecklistItem,
} from '@/types/course-sections';

interface CourseSectionsEditorProps {
  isAr: boolean;
  initialSettings?: CourseSectionSettings | null;
  isSaving: boolean;
  onSave: (settings: CourseSectionSettings) => Promise<void>;
  onNotifySuccess: (msg: string) => void;
  onNotifyWarning: (msg: string) => void;
  onNotifyError: (err: unknown, fallback: string) => void;
}

export function CourseSectionsEditor({
  isAr,
  initialSettings,
  isSaving,
  onSave,
  onNotifySuccess,
  onNotifyWarning,
  onNotifyError,
}: CourseSectionsEditorProps) {
  // 1. Summary & Takeaways & Pro Tip
  const [summaryEnabled, setSummaryEnabled] = useState(true);
  const [summaryTitleAr, setSummaryTitleAr] = useState('');
  const [summaryTitleEn, setSummaryTitleEn] = useState('');
  const [keyPointsAr, setKeyPointsAr] = useState<string[]>([]);
  const [keyPointsEn, setKeyPointsEn] = useState<string[]>([]);
  const [proTipEnabled, setProTipEnabled] = useState(true);
  const [proTipTitleAr, setProTipTitleAr] = useState('');
  const [proTipTitleEn, setProTipTitleEn] = useState('');
  const [proTipContentAr, setProTipContentAr] = useState('');
  const [proTipContentEn, setProTipContentEn] = useState('');

  // 2. Professional Examination List
  const [examEnabled, setExamEnabled] = useState(true);
  const [examTitleAr, setExamTitleAr] = useState('');
  const [examTitleEn, setExamTitleEn] = useState('');
  const [examSubtitleAr, setExamSubtitleAr] = useState('');
  const [examSubtitleEn, setExamSubtitleEn] = useState('');
  const [examItems, setExamItems] = useState<ExaminationChecklistItem[]>([]);

  // 3. Attached Files & Charts
  const [filesEnabled, setFilesEnabled] = useState(true);
  const [filesTitleAr, setFilesTitleAr] = useState('');
  const [filesTitleEn, setFilesTitleEn] = useState('');
  const [attachedItems, setAttachedItems] = useState<CourseAttachmentItem[]>([]);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const chartImageInputRef = useRef<HTMLInputElement | null>(null);

  // 4. Tasks & Notes
  const [notesEnabled, setNotesEnabled] = useState(true);
  const [notesTitleAr, setNotesTitleAr] = useState('');
  const [notesTitleEn, setNotesTitleEn] = useState('');
  const [notesSubtitleAr, setNotesSubtitleAr] = useState('');
  const [notesSubtitleEn, setNotesSubtitleEn] = useState('');
  const [promptsAr, setPromptsAr] = useState<string[]>([]);
  const [promptsEn, setPromptsEn] = useState<string[]>([]);

  useEffect(() => {
    const s = initialSettings ?? {};
    setSummaryEnabled(s.lesson_summary?.enabled ?? true);
    setSummaryTitleAr(s.lesson_summary?.title_ar || '');
    setSummaryTitleEn(s.lesson_summary?.title_en || '');
    setKeyPointsAr(Array.isArray(s.lesson_summary?.key_points_ar) ? s.lesson_summary!.key_points_ar! : []);
    setKeyPointsEn(Array.isArray(s.lesson_summary?.key_points_en) ? s.lesson_summary!.key_points_en! : []);
    setProTipEnabled(s.lesson_summary?.pro_tip?.enabled ?? true);
    setProTipTitleAr(s.lesson_summary?.pro_tip?.title_ar || '');
    setProTipTitleEn(s.lesson_summary?.pro_tip?.title_en || '');
    setProTipContentAr(s.lesson_summary?.pro_tip?.content_ar || '');
    setProTipContentEn(s.lesson_summary?.pro_tip?.content_en || '');

    setExamEnabled(s.examination_list?.enabled ?? true);
    setExamTitleAr(s.examination_list?.title_ar || '');
    setExamTitleEn(s.examination_list?.title_en || '');
    setExamSubtitleAr(s.examination_list?.subtitle_ar || '');
    setExamSubtitleEn(s.examination_list?.subtitle_en || '');
    setExamItems(Array.isArray(s.examination_list?.items) ? s.examination_list!.items! : []);

    setFilesEnabled(s.attached_files?.enabled ?? true);
    setFilesTitleAr(s.attached_files?.title_ar || '');
    setFilesTitleEn(s.attached_files?.title_en || '');
    setAttachedItems(Array.isArray(s.attached_files?.items) ? s.attached_files!.items! : []);

    setNotesEnabled(s.tasks_notes?.enabled ?? true);
    setNotesTitleAr(s.tasks_notes?.title_ar || '');
    setNotesTitleEn(s.tasks_notes?.title_en || '');
    setNotesSubtitleAr(s.tasks_notes?.subtitle_ar || '');
    setNotesSubtitleEn(s.tasks_notes?.subtitle_en || '');
    setPromptsAr(Array.isArray(s.tasks_notes?.quick_prompts_ar) ? s.tasks_notes!.quick_prompts_ar! : []);
    setPromptsEn(Array.isArray(s.tasks_notes?.quick_prompts_en) ? s.tasks_notes!.quick_prompts_en! : []);
  }, [initialSettings]);

  const formatBytesLabel = (bytes: number): string => {
    if (!bytes) return '';
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  };

  const handleUploadAttachmentPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      onNotifyWarning(isAr ? 'يرجى اختيار ملف PDF صالح.' : 'Please select a valid PDF file.');
      return;
    }
    setIsUploadingFile(true);
    try {
      const res = await uploadAdminPdf(file);
      const url = res?.relative_url || res?.url;
      if (url) {
        const base = file.name.replace(/\.[^/.]+$/, '');
        setAttachedItems((prev) => [
          ...prev,
          {
            id: `att_${Date.now().toString(36)}`,
            title_ar: base,
            title_en: base,
            type: 'pdf',
            url,
            size: formatBytesLabel(file.size),
          },
        ]);
        setFilesEnabled(true);
        onNotifySuccess(isAr ? 'تم رفع ملف الـ PDF المرفق بنجاح.' : 'Attached PDF uploaded.');
      }
    } catch (err) {
      onNotifyError(err, isAr ? 'تعذّر رفع ملف الـ PDF.' : 'Failed to upload PDF.');
    } finally {
      setIsUploadingFile(false);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
    }
  };

  const handleUploadAttachmentChart = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateLocalImageFile(file, isAr);
    if (!validation.valid) {
      onNotifyWarning(validation.error || (isAr ? 'صورة غير صالحة.' : 'Invalid image file.'));
      return;
    }
    setIsUploadingFile(true);
    try {
      const res = await uploadAdminImage(file, 'courses');
      if (res?.url) {
        const base = file.name.replace(/\.[^/.]+$/, '');
        setAttachedItems((prev) => [
          ...prev,
          {
            id: `cht_${Date.now().toString(36)}`,
            title_ar: base,
            title_en: base,
            type: 'chart',
            url: res.url,
            size: formatBytesLabel(file.size),
          },
        ]);
        setFilesEnabled(true);
        onNotifySuccess(isAr ? 'تم رفع المخطط / الصورة بنجاح.' : 'Chart / image uploaded.');
      }
    } catch (err) {
      onNotifyError(err, isAr ? 'تعذّر رفع المخطط.' : 'Failed to upload chart image.');
    } finally {
      setIsUploadingFile(false);
      if (chartImageInputRef.current) chartImageInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: CourseSectionSettings = {
      ...(initialSettings?.outcomes ? { outcomes: initialSettings.outcomes } : {}),
      lesson_summary: {
        enabled: summaryEnabled,
        title_ar: summaryTitleAr.trim() || null,
        title_en: summaryTitleEn.trim() || null,
        key_points_ar: keyPointsAr.map((s) => s.trim()).filter(Boolean),
        key_points_en: keyPointsEn.map((s) => s.trim()).filter(Boolean),
        pro_tip: {
          enabled: proTipEnabled,
          title_ar: proTipTitleAr.trim(),
          title_en: proTipTitleEn.trim(),
          content_ar: proTipContentAr.trim(),
          content_en: proTipContentEn.trim(),
        },
      },
      examination_list: {
        enabled: examEnabled,
        title_ar: examTitleAr.trim() || null,
        title_en: examTitleEn.trim() || null,
        subtitle_ar: examSubtitleAr.trim() || null,
        subtitle_en: examSubtitleEn.trim() || null,
        items: examItems
          .map((i) => ({
            title_ar: i.title_ar.trim(),
            title_en: i.title_en.trim(),
            desc_ar: i.desc_ar.trim(),
            desc_en: i.desc_en.trim(),
          }))
          .filter((i) => i.title_ar || i.title_en || i.desc_ar || i.desc_en),
      },
      attached_files: {
        enabled: filesEnabled,
        title_ar: filesTitleAr.trim() || null,
        title_en: filesTitleEn.trim() || null,
        items: attachedItems.filter((i) => i.title_ar.trim() || i.title_en.trim() || i.url),
      },
      tasks_notes: {
        enabled: notesEnabled,
        title_ar: notesTitleAr.trim() || null,
        title_en: notesTitleEn.trim() || null,
        subtitle_ar: notesSubtitleAr.trim() || null,
        subtitle_en: notesSubtitleEn.trim() || null,
        quick_prompts_ar: promptsAr.map((s) => s.trim()).filter(Boolean),
        quick_prompts_en: promptsEn.map((s) => s.trim()).filter(Boolean),
      },
    };
    await onSave(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" data-testid="admin-course-sections-editor">
      {/* 1. Summary of this training part */}
      <div className="bg-surface-card border border-border-subtle rounded-2xl p-5 sm:p-6 space-y-4">
        <SectionToggleRow
          id="toggle-section-summary"
          checked={summaryEnabled}
          onChange={setSummaryEnabled}
          icon={<FileText className="w-4 h-4" />}
          title={isAr ? 'ملخص الجزء التدريبي والمهارات وسر المهنة' : 'Summary of This Training Part & Takeaways'}
          subtitle={
            isAr
              ? 'إظهار أو إخفاء تبويب محتوى الدرس وضبط المخرجات الافتراضية ونصيحة المهنة (ويمكن تخصيصها لكل جزء).'
              : 'Show/hide the Lesson Content tab and set default takeaways & Pro Tip (overrideable per part).'
          }
          isAr={isAr}
        />

        {summaryEnabled && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-content-muted mb-1">
                  {isAr ? 'عنوان القسم بالعربية (اختياري)' : 'Arabic Section Title (Optional)'}
                </label>
                <input
                  type="text"
                  value={summaryTitleAr}
                  onChange={(e) => setSummaryTitleAr(e.target.value)}
                  placeholder={isAr ? 'ملخص هذا الجزء التدريبي' : 'ملخص هذا الجزء التدريبي'}
                  className="w-full px-3 py-2 bg-surface-elevated border border-border-subtle rounded-xl text-xs text-content-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-content-muted mb-1">
                  {isAr ? 'عنوان القسم بالإنجليزية (اختياري)' : 'English Section Title (Optional)'}
                </label>
                <input
                  type="text"
                  value={summaryTitleEn}
                  onChange={(e) => setSummaryTitleEn(e.target.value)}
                  placeholder="Summary of This Training Part"
                  className="w-full px-3 py-2 bg-surface-elevated border border-border-subtle rounded-xl text-xs text-content-primary"
                />
              </div>
            </div>

            {/* Key Takeaways List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-content-primary">
                  {isAr ? 'المخرجات والمهارات العملية الافتراضية' : 'Default Hands-on Takeaways'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setKeyPointsAr((p) => [...p, '']);
                    setKeyPointsEn((p) => [...p, '']);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-surface-elevated border border-border-subtle text-xs font-bold text-primary inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إضافة نقطة' : 'Add Takeaway'}</span>
                </button>
              </div>
              {Array.from({ length: Math.max(keyPointsAr.length, keyPointsEn.length) }).map((_, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                  <input
                    type="text"
                    value={keyPointsAr[idx] || ''}
                    onChange={(e) => {
                      const next = [...keyPointsAr];
                      next[idx] = e.target.value;
                      setKeyPointsAr(next);
                    }}
                    placeholder={isAr ? `النقطة #${idx + 1} بالعربية` : `Arabic takeaway #${idx + 1}`}
                    className="w-full px-3 py-2 bg-surface-elevated border border-border-subtle rounded-lg text-xs text-content-primary"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={keyPointsEn[idx] || ''}
                      onChange={(e) => {
                        const next = [...keyPointsEn];
                        next[idx] = e.target.value;
                        setKeyPointsEn(next);
                      }}
                      placeholder={`English takeaway #${idx + 1}`}
                      className="w-full px-3 py-2 bg-surface-elevated border border-border-subtle rounded-lg text-xs text-content-primary"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setKeyPointsAr((p) => p.filter((_, i) => i !== idx));
                        setKeyPointsEn((p) => p.filter((_, i) => i !== idx));
                      }}
                      className="p-2 rounded-lg text-content-muted hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pro Tip */}
            <div className="p-3.5 rounded-xl bg-surface-secondary/50 border border-border-subtle space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-content-primary inline-flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 text-brand-gold" />
                  <span>{isAr ? 'سر المهنة / نصيحة تطبيقية' : 'Pro Trade Secret / Practical Tip'}</span>
                </span>
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={proTipEnabled}
                    onChange={(e) => setProTipEnabled(e.target.checked)}
                    className="accent-emerald-500 cursor-pointer"
                  />
                  <span>{proTipEnabled ? (isAr ? 'مفعّل' : 'Shown') : isAr ? 'مخفي' : 'Hidden'}</span>
                </label>
              </div>
              {proTipEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={proTipTitleAr}
                    onChange={(e) => setProTipTitleAr(e.target.value)}
                    placeholder={isAr ? 'عنوان النصيحة (عربي)' : 'Tip Title (AR)'}
                    className="w-full px-3 py-2 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary"
                  />
                  <input
                    type="text"
                    value={proTipTitleEn}
                    onChange={(e) => setProTipTitleEn(e.target.value)}
                    placeholder="Tip Title (EN)"
                    className="w-full px-3 py-2 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary"
                  />
                  <textarea
                    rows={2}
                    value={proTipContentAr}
                    onChange={(e) => setProTipContentAr(e.target.value)}
                    placeholder={isAr ? 'محتوى النصيحة بالعربية...' : 'Tip Content (AR)'}
                    className="w-full px-3 py-2 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary"
                  />
                  <textarea
                    rows={2}
                    value={proTipContentEn}
                    onChange={(e) => setProTipContentEn(e.target.value)}
                    placeholder="Tip Content (EN)..."
                    className="w-full px-3 py-2 bg-surface-card border border-border-subtle rounded-lg text-xs text-content-primary"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Professional Examination List */}
      <ExaminationListCard
        isAr={isAr}
        enabled={examEnabled}
        onToggle={setExamEnabled}
        titleAr={examTitleAr}
        onTitleAr={setExamTitleAr}
        titleEn={examTitleEn}
        onTitleEn={setExamTitleEn}
        subtitleAr={examSubtitleAr}
        onSubtitleAr={setExamSubtitleAr}
        subtitleEn={examSubtitleEn}
        onSubtitleEn={setExamSubtitleEn}
        items={examItems}
        setItems={setExamItems}
      />

      {/* 3. Attached Files & Charts */}
      <AttachedFilesCard
        isAr={isAr}
        enabled={filesEnabled}
        onToggle={setFilesEnabled}
        titleAr={filesTitleAr}
        onTitleAr={setFilesTitleAr}
        titleEn={filesTitleEn}
        onTitleEn={setFilesTitleEn}
        items={attachedItems}
        setItems={setAttachedItems}
        isUploading={isUploadingFile}
        pdfInputRef={pdfInputRef}
        chartImageInputRef={chartImageInputRef}
        onUploadPdf={handleUploadAttachmentPdf}
        onUploadChart={handleUploadAttachmentChart}
      />

      {/* 4. Tasks & Notes */}
      <TasksNotesCard
        isAr={isAr}
        enabled={notesEnabled}
        onToggle={setNotesEnabled}
        titleAr={notesTitleAr}
        onTitleAr={setNotesTitleAr}
        titleEn={notesTitleEn}
        onTitleEn={setNotesTitleEn}
        subtitleAr={notesSubtitleAr}
        onSubtitleAr={setNotesSubtitleAr}
        subtitleEn={notesSubtitleEn}
        onSubtitleEn={setNotesSubtitleEn}
        promptsAr={promptsAr}
        setPromptsAr={setPromptsAr}
        promptsEn={promptsEn}
        setPromptsEn={setPromptsEn}
      />

      {/* Single Primary Save CTA */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          data-testid="save-course-sections-btn"
          className="min-h-11 inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{isAr ? 'حفظ إعدادات أقسام الدرس' : 'Save Lesson Sections'}</span>
        </button>
      </div>
    </form>
  );
}
