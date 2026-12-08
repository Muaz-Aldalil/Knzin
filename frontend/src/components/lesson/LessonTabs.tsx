'use client';

/**
 * Purpose: Learner lesson companion tabs (Summary, Professional Examination Checklist, Attached Files & Charts, Tasks & Notes).
 * Reused In: LessonPlayerClientView.tsx on /[locale]/courses/[slug]/learn.
 * Key Inputs: resolvedSections (Course defaults + Part overrides), courseSlug, partNumber, isUnlocked.
 */

import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import {
  FileText,
  Lightbulb,
  CheckCircle2,
  FolderArchive,
  ClipboardCheck,
  ShieldCheck,
  Loader2,
  ListTodo,
  Plus,
  Trash2,
  Check,
  Copy,
} from 'lucide-react';
import { LessonResource } from '@/lib/course-content';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/lib/api-client';
import { getUserErrorMessage } from '@/lib/user-error';
import { InAppPdfReader } from '@/components/lesson/InAppPdfReader';
import { AppImage } from '@/components/ui/AppImage';
import type { CourseAttachmentItem } from '@/types/course-sections';
import type { ResolvedLessonSections } from '@/lib/lesson-sections';

export interface TodoNoteItem {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
}

interface LessonTabsProps {
  summary: string;
  keyPoints: string[];
  proTip?: {
    title: string;
    content: string;
  } | null;
  resources: Array<LessonResource | CourseAttachmentItem>;
  courseSlug: string;
  partNumber: number;
  isUnlocked?: boolean;
  resolvedSections?: ResolvedLessonSections;
}

export function LessonTabs({
  summary,
  keyPoints,
  proTip,
  resources,
  courseSlug,
  partNumber,
  isUnlocked = true,
  resolvedSections,
}: LessonTabsProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const checklistKey = `knzin_checklist_${courseSlug}_part_${partNumber}`;
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});

  const storageKey = `knzin_note_${courseSlug}_part_${partNumber}`;
  const [todoItems, setTodoItems] = useState<TodoNoteItem[]>([]);
  const [newTodoText, setNewTodoText] = useState('');
  const [todoFilter, setTodoFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [isCopied, setIsCopied] = useState(false);
  const [isNoteSaved, setIsNoteSaved] = useState(false);

  const [embeddedResourceUrl, setEmbeddedResourceUrl] = useState<string | null>(null);
  const [embeddedResourceTitle, setEmbeddedResourceTitle] = useState<string>('');
  const [embeddedResourceKind, setEmbeddedResourceKind] = useState<'pdf' | 'image'>('pdf');

  useEffect(() => {
    setEmbeddedResourceUrl(null);
    setDownloadError(null);
    if (typeof window === 'undefined') return;

    const savedChecklist = localStorage.getItem(checklistKey);
    if (savedChecklist) {
      try {
        setCheckedItems(JSON.parse(savedChecklist));
      } catch {
        setCheckedItems({});
      }
    } else {
      setCheckedItems({});
    }

    const rawNotes = localStorage.getItem(storageKey);
    if (rawNotes) {
      try {
        const parsed = JSON.parse(rawNotes);
        if (Array.isArray(parsed)) {
          setTodoItems(parsed);
        } else if (typeof parsed === 'string' && parsed.trim().length > 0) {
          setTodoItems(
            parsed
              .split('\n')
              .map((line: string) => line.trim())
              .filter(Boolean)
              .map((text: string, idx: number) => ({
                id: `migrated-${idx}-${Date.now()}`,
                text,
                completed: false,
                createdAt: Date.now() - idx * 1000,
              }))
          );
        } else {
          setTodoItems([]);
        }
      } catch {
        if (rawNotes.trim().length > 0) {
          setTodoItems(
            rawNotes
              .split('\n')
              .map((line: string) => line.trim())
              .filter(Boolean)
              .map((text: string, idx: number) => ({
                id: `legacy-${idx}-${Date.now()}`,
                text,
                completed: false,
                createdAt: Date.now() - idx * 1000,
              }))
          );
        } else {
          setTodoItems([]);
        }
      }
    } else {
      setTodoItems([]);
    }
  }, [storageKey, checklistKey]);

  const saveTodoItems = (items: TodoNoteItem[]) => {
    setTodoItems(items);
    if (typeof window !== 'undefined') {
      localStorage.setItem(storageKey, JSON.stringify(items));
      setIsNoteSaved(true);
      setTimeout(() => setIsNoteSaved(false), 1500);
    }
  };

  const handleAddTodo = (textToAdd?: string) => {
    const text = (textToAdd ?? newTodoText).trim();
    if (!text) return;
    const newItem: TodoNoteItem = {
      id: `todo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text,
      completed: false,
      createdAt: Date.now(),
    };
    saveTodoItems([newItem, ...todoItems]);
    if (!textToAdd) setNewTodoText('');
  };

  const handleToggleTodo = (id: string) => {
    saveTodoItems(todoItems.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item)));
  };

  const handleDeleteTodo = (id: string) => {
    saveTodoItems(todoItems.filter((item) => item.id !== id));
  };

  const handleClearCompleted = () => {
    saveTodoItems(todoItems.filter((item) => !item.completed));
  };

  const handleCopyTodos = () => {
    if (todoItems.length === 0) return;
    const formatted = todoItems.map((item) => `${item.completed ? '✅' : '⬜'} ${item.text}`).join('\n');
    navigator.clipboard.writeText(formatted);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleOpenResourceInline = async (
    resourceId: string,
    resourceTitle: string,
    declaredType?: string
  ) => {
    setDownloadingId(resourceId);
    setDownloadError(null);

    try {
      const data = await apiClient<{
        resource_id: string;
        download_url: string;
        filename: string;
        resource_type?: 'pdf' | 'image';
        mime_type?: string;
      }>(`/lessons/${courseSlug}/parts/${partNumber}/downloads/${resourceId}`, {
        method: 'POST',
      });

      if (data?.download_url) {
        const isImg =
          data.resource_type === 'image' ||
          Boolean(data.mime_type?.startsWith('image/')) ||
          declaredType === 'image' ||
          declaredType === 'chart';
        setEmbeddedResourceKind(isImg ? 'image' : 'pdf');
        setEmbeddedResourceUrl(data.download_url);
        setEmbeddedResourceTitle(resourceTitle);
      }
    } catch (err: any) {
      setDownloadError(
        getUserErrorMessage(
          err,
          locale,
          'تعذّر فتح الملف المرفق حالياً. يرجى المحاولة مرة أخرى.',
          'Unable to open this attachment right now. Please try again.',
          'load'
        )
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const toggleChecklistItem = (index: number) => {
    const updated = { ...checkedItems, [index]: !checkedItems[index] };
    setCheckedItems(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem(checklistKey, JSON.stringify(updated));
    }
  };

  const summaryEnabled = resolvedSections ? resolvedSections.summary.enabled : true;
  const checklistEnabled = resolvedSections ? resolvedSections.checklist.enabled : true;
  const resourcesEnabled = resolvedSections ? resolvedSections.resources.enabled : true;
  const notesEnabled = resolvedSections ? resolvedSections.notes.enabled : true;

  const effectiveSummary = resolvedSections ? resolvedSections.summary.text : summary;
  const effectiveKeyPoints = resolvedSections ? resolvedSections.summary.keyPoints : keyPoints;
  const effectiveProTip = resolvedSections ? resolvedSections.summary.proTip : proTip ?? null;
  const effectiveResources = resolvedSections ? resolvedSections.resources.items : resources;
  const tasks = resolvedSections ? resolvedSections.checklist.items : [];
  const quickPrompts = resolvedSections ? resolvedSections.notes.quickPrompts : [];

  const enabledTabs: Array<'content' | 'checklist' | 'resources' | 'notes'> = [];
  if (summaryEnabled) enabledTabs.push('content');
  if (checklistEnabled) enabledTabs.push('checklist');
  if (resourcesEnabled) enabledTabs.push('resources');
  if (notesEnabled) enabledTabs.push('notes');

  if (enabledTabs.length === 0) {
    return null;
  }

  const defaultTab = enabledTabs[0];
  const completedTasksCount = tasks.filter((_, idx) => checkedItems[idx]).length;
  const filteredTodos = todoItems.filter((item) => {
    if (todoFilter === 'active') return !item.completed;
    if (todoFilter === 'completed') return item.completed;
    return true;
  });

  return (
    <div className="space-y-6" data-testid="lesson-tabs-container">
      <Tabs key={`${partNumber}-${enabledTabs.join('-')}`} defaultValue={defaultTab} className="w-full">
        <TabsList className="w-full justify-start h-12 p-1 bg-surface-secondary rounded-xl overflow-x-auto scrollbar-none">
          {summaryEnabled && (
            <TabsTrigger value="content" data-testid="lesson-tab-content" className="gap-2 px-4 py-2">
              <FileText className="w-4 h-4 text-primary" />
              <span>
                {resolvedSections?.summary.sectionTitle || (isRtl ? 'محتوى الدرس' : 'Lesson Content')}
              </span>
            </TabsTrigger>
          )}

          {checklistEnabled && (
            <TabsTrigger value="checklist" data-testid="lesson-tab-checklist" className="gap-2 px-4 py-2">
              <ClipboardCheck className="w-4 h-4 text-accent" />
              <span>
                {resolvedSections?.checklist.sectionTitle ||
                  (isRtl ? 'قائمة الفحص المهني' : 'Examination List')}
              </span>
              {tasks.length > 0 && (
                <Badge variant="accent" size="sm" className="px-1.5 py-0 text-[10px] font-black tabular-nums">
                  {completedTasksCount}/{tasks.length}
                </Badge>
              )}
            </TabsTrigger>
          )}

          {resourcesEnabled && (
            <TabsTrigger value="resources" data-testid="lesson-tab-resources" className="gap-2 px-4 py-2">
              <FolderArchive className="w-4 h-4 text-content-secondary" />
              <span>
                {resolvedSections?.resources.sectionTitle ||
                  (isRtl ? 'الملفات والمخططات' : 'Attached Files & Charts')}
              </span>
              {effectiveResources.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-surface text-content-secondary tabular-nums">
                  {effectiveResources.length}
                </span>
              )}
            </TabsTrigger>
          )}

          {notesEnabled && (
            <TabsTrigger value="notes" data-testid="lesson-tab-notes" className="gap-2 px-4 py-2">
              <ListTodo className="w-4 h-4 text-content-secondary" />
              <span>
                {resolvedSections?.notes.sectionTitle ||
                  (isRtl ? 'ملاحظاتي ومهامي' : 'Tasks & Notes')}
              </span>
              {todoItems.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-surface text-content-secondary tabular-nums">
                  {todoItems.filter((i) => i.completed).length}/{todoItems.length}
                </span>
              )}
            </TabsTrigger>
          )}
        </TabsList>

        {/* Tab 1: Training Part Summary */}
        {summaryEnabled && (
          <TabsContent value="content" className="space-y-6 mt-4">
            <div className="space-y-2">
              <h3 className="text-sm sm:text-base font-bold text-content-primary">
                {resolvedSections?.summary.sectionTitle ||
                  (isRtl ? 'ملخص هذا الجزء التدريبي' : 'Summary of This Training Part')}
              </h3>
              {effectiveSummary ? (
                <p className="text-xs sm:text-sm text-content-secondary leading-relaxed whitespace-pre-line">
                  {effectiveSummary}
                </p>
              ) : (
                <p className="text-xs text-content-muted">
                  {isRtl ? 'لا يوجد ملخص نصي مضاف لهذا الجزء بعد.' : 'No summary added for this part yet.'}
                </p>
              )}
            </div>

            {effectiveKeyPoints && effectiveKeyPoints.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-border-subtle">
                <h4 className="text-sm font-bold text-content-primary flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{isRtl ? 'المخرجات والمهارات العملية' : 'Hands-on Skills & Takeaways'}</span>
                </h4>
                <ul className="space-y-2.5">
                  {effectiveKeyPoints.map((point, index) => (
                    <li key={index} className="flex items-start gap-2.5 text-xs sm:text-sm text-content-secondary">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-surface-secondary text-content-primary text-[10px] font-bold mt-0.5 tabular-nums">
                        {index + 1}
                      </span>
                      <span className="leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {effectiveProTip && (effectiveProTip.title || effectiveProTip.content) && (
              <div className="p-4 rounded-xl bg-surface-secondary/70 text-content-primary flex items-start gap-3.5">
                <div className="p-1.5 rounded-lg bg-surface text-accent shrink-0 mt-0.5">
                  <Lightbulb className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-accent">
                    {isRtl ? 'سر المهنة' : 'Pro Trade Secret'}
                  </span>
                  {effectiveProTip.title && (
                    <h5 className="text-xs sm:text-sm font-bold">{effectiveProTip.title}</h5>
                  )}
                  {effectiveProTip.content && (
                    <p className="text-xs text-content-secondary leading-relaxed whitespace-pre-line">
                      {effectiveProTip.content}
                    </p>
                  )}
                </div>
              </div>
            )}
          </TabsContent>
        )}

        {/* Tab 2: Professional Examination List */}
        {checklistEnabled && (
          <TabsContent value="checklist" className="space-y-4 mt-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-content-primary flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {resolvedSections?.checklist.sectionTitle ||
                      (isRtl ? 'خطوات الفحص والتطبيق العملي' : 'Professional Examination List')}
                  </span>
                </h3>
                <p className="text-xs text-content-secondary mt-0.5">
                  {resolvedSections?.checklist.sectionSubtitle ||
                    (isRtl
                      ? 'تحقق من تنفيذ معايير الجودة والسلامة قبل إنهاء هذا الجزء المهني.'
                      : 'Verify practical quality and safety steps before concluding this part.')}
                </p>
              </div>
              {tasks.length > 0 && (
                <Badge variant={completedTasksCount === tasks.length ? 'success' : 'outline'} size="sm">
                  {completedTasksCount === tasks.length
                    ? isRtl
                      ? 'تم التحقق بالكامل ✓'
                      : 'All Checked ✓'
                    : `${completedTasksCount} / ${tasks.length} ${isRtl ? 'منجز' : 'Done'}`}
                </Badge>
              )}
            </div>

            {tasks.length > 0 ? (
              <div className="space-y-2.5">
                {tasks.map((task, idx) => {
                  const isChecked = !!checkedItems[idx];
                  return (
                    <div
                      key={idx}
                      onClick={() => toggleChecklistItem(idx)}
                      className={`p-3.5 rounded-lg border transition-colors cursor-pointer flex items-start gap-3 select-none ${
                        isChecked
                          ? 'bg-surface-secondary/70 border-border-subtle'
                          : 'bg-surface border-border-subtle hover:border-border'
                      }`}
                    >
                      <div
                        className={`size-5 rounded border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                          isChecked
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-border-strong bg-surface'
                        }`}
                      >
                        {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </div>
                      <div className="flex-1">
                        <h5
                          className={`text-xs sm:text-sm font-semibold ${
                            isChecked ? 'line-through text-content-muted' : 'text-content-primary'
                          }`}
                        >
                          {task.title}
                        </h5>
                        {task.desc && (
                          <p className="text-xs text-content-secondary mt-0.5 leading-relaxed">{task.desc}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-content-muted py-6 text-center">
                {isRtl
                  ? 'لم تُضف بنود لقائمة الفحص المهني بعد.'
                  : 'No professional examination items added yet.'}
              </p>
            )}
          </TabsContent>
        )}

        {/* Tab 3: Attached Files & Charts */}
        {resourcesEnabled && (
          <TabsContent value="resources" className="space-y-4 mt-4">
            <h3 className="text-sm sm:text-base font-bold text-content-primary">
              {resolvedSections?.resources.sectionTitle ||
                (isRtl ? 'الملفات والمخططات الملحقة (قراءة داخل المنصة)' : 'Attached Files & Charts (In-Platform)')}
            </h3>

            {downloadError && (
              <div className="p-3 rounded-lg bg-surface-secondary text-xs text-rose-600 dark:text-rose-400">
                {downloadError}
              </div>
            )}

            {!isUnlocked ? (
              <div className="p-8 rounded-xl border border-dashed border-border-strong text-center space-y-3 bg-surface-secondary/40">
                <FolderArchive className="w-10 h-10 text-content-muted mx-auto" />
                <h4 className="text-xs sm:text-sm font-bold text-content-primary">
                  {isRtl ? 'الملفات والمخططات مقفلة' : 'Attached Files Locked'}
                </h4>
                <p className="text-xs text-content-secondary max-w-sm mx-auto leading-relaxed">
                  {isRtl
                    ? 'الملفات والمخططات الملحقة تصبح متاحة للعرض داخل المنصة بعد شراء هذا الجزء أو الباقة الكاملة.'
                    : 'Attached files and charts become available for inline viewing after unlocking this training part.'}
                </p>
              </div>
            ) : effectiveResources && effectiveResources.length > 0 ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {effectiveResources.map((res, idx) => (
                    <button
                      key={res.id || idx}
                      type="button"
                      onClick={() =>
                        handleOpenResourceInline(
                          res.id,
                          isRtl ? res.title_ar : res.title_en,
                          res.type
                        )
                      }
                      disabled={downloadingId === res.id}
                      className="min-h-11 p-3 rounded-lg border border-border-subtle bg-surface hover:border-border transition-colors flex items-center justify-between gap-3 group text-start w-full cursor-pointer disabled:opacity-70"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 rounded-md bg-surface-secondary text-primary shrink-0">
                          {downloadingId === res.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <FolderArchive className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h5 className="text-xs font-semibold text-content-primary group-hover:text-primary transition-colors truncate">
                            {isRtl ? res.title_ar : res.title_en}
                          </h5>
                          <span className="text-[10px] font-mono text-content-muted">
                            {(res.type || 'pdf').toUpperCase()}
                            {res.size ? ` • ${res.size}` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-primary shrink-0">
                        {isRtl ? 'عرض داخل المنصة' : 'View In-Platform'}
                      </span>
                    </button>
                  ))}
                </div>

                {embeddedResourceUrl && (
                  <div
                    onContextMenu={(e) => e.preventDefault()}
                    className="rounded-2xl border border-border-subtle bg-surface overflow-hidden select-none"
                  >
                    <div className="p-3 bg-surface-secondary border-b border-border-subtle flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-content-primary truncate">
                        {embeddedResourceTitle || (isRtl ? 'عارض المورد المدمج' : 'Embedded Resource Viewer')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEmbeddedResourceUrl(null)}
                        className="min-h-9 px-3 py-1 rounded-md bg-surface hover:bg-surface-elevated text-content-secondary hover:text-content-primary text-xs font-bold transition-colors cursor-pointer shrink-0"
                      >
                        {isRtl ? 'إغلاق العارض' : 'Close Viewer'}
                      </button>
                    </div>
                    {embeddedResourceKind === 'image' ? (
                      <div className="p-4 bg-black flex items-center justify-center">
                        <AppImage
                          src={embeddedResourceUrl}
                          alt={embeddedResourceTitle}
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                          className="max-w-full max-h-[75dvh] object-contain rounded-lg"
                        />
                      </div>
                    ) : (
                      <InAppPdfReader
                        src={`${embeddedResourceUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                        title={embeddedResourceTitle || 'In-App Resource'}
                        heightClassName="h-[65dvh] sm:h-[680px]"
                      />
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-content-muted py-6 text-center">
                {isRtl ? 'لا توجد ملفات مرفقة لهذا الجزء.' : 'No resources attached to this part.'}
              </p>
            )}
          </TabsContent>
        )}

        {/* Tab 4: Tasks & Notes */}
        {notesEnabled && (
          <TabsContent value="notes" className="space-y-4 mt-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ListTodo className="w-5 h-5 text-primary" />
                  <h3 className="text-sm sm:text-base font-bold text-content-primary">
                    {resolvedSections?.notes.sectionTitle ||
                      (isRtl ? 'قائمة مهام وملاحظات التطبيق العملي' : 'Tasks & Notes')}
                  </h3>
                  {todoItems.length > 0 && (
                    <span className="text-[11px] font-bold text-primary tabular-nums">
                      {todoItems.filter((i) => i.completed).length} / {todoItems.length} {isRtl ? 'منجز' : 'done'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-content-secondary">
                  {resolvedSections?.notes.sectionSubtitle ||
                    (isRtl
                      ? 'سجّل خطواتك العملية والمهام التي تنوي تطبيقها لهذا الجزء.'
                      : 'Track your practical steps, reminders, and notes for this part.')}
                </p>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                {isNoteSaved && (
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'محفوظ تلقائياً' : 'Auto-saved'}</span>
                  </span>
                )}
                {todoItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyTodos}
                    className="px-2.5 py-1.5 rounded-lg border border-border-subtle hover:bg-surface-secondary text-content-secondary hover:text-content-primary text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600 font-bold">{isRtl ? 'تم النسخ!' : 'Copied!'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'نسخ' : 'Copy'}</span>
                      </>
                    )}
                  </button>
                )}
                {todoItems.some((i) => i.completed) && (
                  <button
                    type="button"
                    onClick={handleClearCompleted}
                    className="px-2.5 py-1.5 rounded-lg border border-border-subtle hover:bg-surface-secondary text-content-muted hover:text-rose-600 text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'مسح المكتمل' : 'Clear Done'}</span>
                  </button>
                )}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddTodo();
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <input
                  type="text"
                  value={newTodoText}
                  onChange={(e) => setNewTodoText(e.target.value)}
                  placeholder={
                    isRtl
                      ? 'أضف مهمة أو ملاحظة تطبيقية...'
                      : 'Add a to-do task or practical note...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border-subtle bg-input-bg text-content-primary text-xs sm:text-sm focus:outline-none focus:border-primary transition-colors placeholder:text-content-muted"
                />
              </div>
              <button
                type="submit"
                disabled={!newTodoText.trim()}
                className="min-h-11 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-40 text-white text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shadow-xs shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                <span>{isRtl ? 'إضافة' : 'Add'}</span>
              </button>
            </form>

            {quickPrompts.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-content-muted block">
                  {isRtl ? 'مقترحات سريعة للإضافة:' : 'Quick prompts:'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {quickPrompts.map((suggestion, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAddTodo(suggestion)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-secondary/80 hover:bg-surface-elevated hover:text-primary text-[11px] font-medium text-content-secondary transition-all cursor-pointer"
                    >
                      <Plus className="w-3 h-3 opacity-60" />
                      <span>{suggestion}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {todoItems.length > 0 && (
              <div className="flex items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-surface-secondary text-xs">
                  {(['all', 'active', 'completed'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setTodoFilter(mode)}
                      className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                        todoFilter === mode
                          ? 'bg-surface text-primary shadow-xs'
                          : 'text-content-secondary hover:text-content-primary'
                      }`}
                    >
                      {mode === 'all'
                        ? isRtl
                          ? 'الكل'
                          : 'All'
                        : mode === 'active'
                          ? isRtl
                            ? 'قيد التنفيذ'
                            : 'Active'
                          : isRtl
                            ? 'المكتملة'
                            : 'Completed'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {filteredTodos.length > 0 ? (
              <div className="space-y-2">
                {filteredTodos.map((item) => (
                  <div
                    key={item.id}
                    className={`group flex items-start gap-3 p-3 rounded-xl border transition-all ${
                      item.completed
                        ? 'bg-surface-secondary/30 border-border-subtle text-content-muted'
                        : 'bg-surface border-border-subtle hover:border-border text-content-primary'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleTodo(item.id)}
                      className="mt-0.5 shrink-0 text-content-muted hover:text-primary transition-colors cursor-pointer"
                      aria-label={item.completed ? 'Mark pending' : 'Mark completed'}
                    >
                      {item.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <div className="w-5 h-5 rounded-md border-2 border-content-muted/40 hover:border-primary transition-colors" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-xs sm:text-sm leading-relaxed break-words ${
                          item.completed ? 'line-through text-content-muted' : 'font-medium text-content-primary'
                        }`}
                      >
                        {item.text}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteTodo(item.id)}
                      className="p-1 rounded-md text-content-muted hover:text-rose-500 transition-colors cursor-pointer"
                      title={isRtl ? 'حذف المهمة' : 'Delete task'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 rounded-2xl border border-dashed border-border-subtle text-center space-y-2">
                <ListTodo className="w-8 h-8 text-content-muted/40 mx-auto" />
                <p className="text-xs sm:text-sm font-semibold text-content-secondary">
                  {todoFilter === 'all'
                    ? isRtl
                      ? 'لا توجد مهام أو ملاحظات بعد. ابدأ بإضافة مهمتك الأولى أعلاه!'
                      : 'No to-do tasks added yet. Start by adding your first task above!'
                    : todoFilter === 'active'
                      ? isRtl
                        ? 'رائع! لا توجد مهام معلقة قيد التنفيذ.'
                        : 'All caught up! No active tasks pending.'
                      : isRtl
                        ? 'لم تكتمل أي مهمة بعد.'
                        : 'No completed tasks yet.'}
                </p>
              </div>
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
