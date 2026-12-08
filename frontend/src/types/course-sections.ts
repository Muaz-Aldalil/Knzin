/**
 * Purpose: Canonical TypeScript types for Feature 044 video orientation, poster frame, and Course/Part section controls.
 * Reused In: Admin course editors, learner Course Detail / Lesson Player views, hooks, and section resolvers.
 * Key Inputs: Matches backend JSON contracts on courses.section_settings and course_parts.lesson_sections.
 */

export type VideoOrientation = 'landscape' | 'portrait';

export type CourseAttachmentType = 'pdf' | 'image' | 'chart' | 'guide' | 'schematic';

export interface CourseAttachmentItem {
  id: string;
  title_ar: string;
  title_en: string;
  type: CourseAttachmentType;
  url?: string | null;
  size?: string;
}

export interface ExaminationChecklistItem {
  title_ar: string;
  title_en: string;
  desc_ar: string;
  desc_en: string;
}

export interface ProTipConfig {
  enabled?: boolean;
  title_ar?: string;
  title_en?: string;
  content_ar?: string;
  content_en?: string;
}

export interface OutcomesSectionSetting {
  enabled?: boolean;
  title_ar?: string | null;
  title_en?: string | null;
  subtitle_ar?: string | null;
  subtitle_en?: string | null;
}

export interface LessonSummarySectionSetting {
  enabled?: boolean;
  title_ar?: string | null;
  title_en?: string | null;
  key_points_ar?: string[];
  key_points_en?: string[];
  pro_tip?: ProTipConfig | null;
}

export interface ExaminationListSectionSetting {
  enabled?: boolean;
  title_ar?: string | null;
  title_en?: string | null;
  subtitle_ar?: string | null;
  subtitle_en?: string | null;
  items?: ExaminationChecklistItem[];
}

export interface AttachedFilesSectionSetting {
  enabled?: boolean;
  title_ar?: string | null;
  title_en?: string | null;
  items?: CourseAttachmentItem[];
}

export interface TasksNotesSectionSetting {
  enabled?: boolean;
  title_ar?: string | null;
  title_en?: string | null;
  subtitle_ar?: string | null;
  subtitle_en?: string | null;
  quick_prompts_ar?: string[];
  quick_prompts_en?: string[];
}

export interface CourseSectionSettings {
  outcomes?: OutcomesSectionSetting;
  lesson_summary?: LessonSummarySectionSetting;
  examination_list?: ExaminationListSectionSetting;
  attached_files?: AttachedFilesSectionSetting;
  tasks_notes?: TasksNotesSectionSetting;
}

export interface PartLessonSections {
  summary_enabled?: boolean | null;
  summary_ar?: string | null;
  summary_en?: string | null;
  key_points_ar?: string[] | null;
  key_points_en?: string[] | null;
  pro_tip?: ProTipConfig | null;
  checklist_enabled?: boolean | null;
  checklist_items?: ExaminationChecklistItem[] | null;
  resources_enabled?: boolean | null;
  resources?: CourseAttachmentItem[] | null;
  notes_enabled?: boolean | null;
  quick_prompts_ar?: string[] | null;
  quick_prompts_en?: string[] | null;
}
