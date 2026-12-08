/**
 * Purpose: Pure deterministic resolver combining Course-level section_settings and Part-level lesson_sections overrides.
 * Reused In: LearningOutcomes.tsx, CourseDetailClientView.tsx, LessonPlayerClientView.tsx, LessonTabs.tsx, and unit tests.
 * Key Inputs: Course & CoursePart API objects, active locale ('ar' | 'en'), optional legacy PartExtendedContent.
 */

import type {
  CourseAttachmentItem,
  CourseSectionSettings,
  PartLessonSections,
} from '@/types/course-sections';
import type { PartExtendedContent } from '@/lib/course-content';

export interface ResolvedOutcomeCard {
  title: string;
  description: string;
}

export interface ResolvedOutcomesSection {
  visible: boolean;
  title?: string;
  subtitle?: string;
  items: ResolvedOutcomeCard[];
}

export interface ResolvedChecklistTask {
  title: string;
  desc: string;
}

export interface ResolvedLessonSections {
  summary: {
    enabled: boolean;
    sectionTitle?: string;
    text: string;
    keyPoints: string[];
    proTip: { title: string; content: string } | null;
  };
  checklist: {
    enabled: boolean;
    sectionTitle?: string;
    sectionSubtitle?: string;
    items: ResolvedChecklistTask[];
  };
  resources: {
    enabled: boolean;
    sectionTitle?: string;
    items: CourseAttachmentItem[];
  };
  notes: {
    enabled: boolean;
    sectionTitle?: string;
    sectionSubtitle?: string;
    quickPrompts: string[];
  };
}

function pickLocalized(isAr: boolean, ar?: string | null, en?: string | null): string {
  const primary = (isAr ? ar : en)?.trim() ?? '';
  if (primary) return primary;
  return ((isAr ? en : ar)?.trim() ?? '');
}

function pickLocalizedList(isAr: boolean, ar?: string[] | null, en?: string[] | null): string[] {
  const primary = Array.isArray(isAr ? ar : en)
    ? (isAr ? ar! : en!).map((s) => (s || '').trim()).filter(Boolean)
    : [];
  if (primary.length > 0) return primary;
  const fallback = Array.isArray(isAr ? en : ar)
    ? (isAr ? en! : ar!).map((s) => (s || '').trim()).filter(Boolean)
    : [];
  return fallback;
}

/**
 * Resolves visibility, custom headings, and items for "What You Will Master" on Course Detail.
 * Never falls back to unrelated hardcoded auto-detailing skills when outcomes are empty or disabled.
 */
export function resolveOutcomesSection(params: {
  outcomes?: Array<{
    title_ar?: string;
    title_en?: string;
    title?: string;
    desc_ar?: string;
    desc_en?: string;
    description?: string;
  }> | null;
  sectionSettings?: CourseSectionSettings | null;
  legacyOutcomes?: ResolvedOutcomeCard[] | null;
  locale: string;
}): ResolvedOutcomesSection {
  const isAr = params.locale === 'ar';
  const cfg = params.sectionSettings?.outcomes;

  if (cfg?.enabled === false) {
    return { visible: false, items: [] };
  }

  const title = pickLocalized(isAr, cfg?.title_ar, cfg?.title_en) || undefined;
  const subtitle = pickLocalized(isAr, cfg?.subtitle_ar, cfg?.subtitle_en) || undefined;

  // Explicit array from DB (including empty [] when admin cleared outcomes) takes strict precedence
  if (Array.isArray(params.outcomes)) {
    const mapped = params.outcomes
      .map((o) => ({
        title: pickLocalized(isAr, o.title_ar ?? o.title, o.title_en ?? o.title),
        description: pickLocalized(isAr, o.desc_ar ?? o.description, o.desc_en ?? o.description),
      }))
      .filter((o) => o.title || o.description);

    return {
      visible: mapped.length > 0,
      title,
      subtitle,
      items: mapped,
    };
  }

  // Only untouched legacy seeded courses with outcomes === null and matching slug use legacyOutcomes
  if (params.legacyOutcomes && params.legacyOutcomes.length > 0) {
    return {
      visible: true,
      title,
      subtitle,
      items: params.legacyOutcomes,
    };
  }

  return { visible: false, title, subtitle, items: [] };
}

/**
 * Resolves all 4 LessonTabs sections using deterministic precedence:
 * 1. Visibility: Part override (boolean) -> Course section_settings (boolean) -> true
 * 2. Content: Part override (non-null) -> Course section_settings -> untouched legacy slug data (never fake Figma/car defaults)
 */
export function resolveLessonSections(params: {
  sectionSettings?: CourseSectionSettings | null;
  partLessonSections?: PartLessonSections | null;
  partSyllabusAr?: string | null;
  partSyllabusEn?: string | null;
  legacyExtended?: PartExtendedContent | null;
  locale: string;
}): ResolvedLessonSections {
  const isAr = params.locale === 'ar';
  const courseCfg = params.sectionSettings ?? null;
  const partCfg = params.partLessonSections ?? null;
  const legacy = params.legacyExtended ?? null;

  // 1. Training Part Summary + Key Takeaways + Pro Tip
  const summaryEnabled =
    typeof partCfg?.summary_enabled === 'boolean'
      ? partCfg.summary_enabled
      : courseCfg?.lesson_summary?.enabled ?? true;

  const partSummaryOverride = pickLocalized(isAr, partCfg?.summary_ar, partCfg?.summary_en);
  const partSyllabusText = pickLocalized(isAr, params.partSyllabusAr, params.partSyllabusEn);
  const legacySummaryText = legacy ? pickLocalized(isAr, legacy.summary_ar, legacy.summary_en) : '';
  const summaryText = partSummaryOverride || partSyllabusText || legacySummaryText;

  const hasPartKeyPoints = Array.isArray(partCfg?.key_points_ar) || Array.isArray(partCfg?.key_points_en);
  const hasCourseKeyPoints =
    Array.isArray(courseCfg?.lesson_summary?.key_points_ar) ||
    Array.isArray(courseCfg?.lesson_summary?.key_points_en);

  let keyPoints: string[] = [];
  if (hasPartKeyPoints) {
    keyPoints = pickLocalizedList(isAr, partCfg?.key_points_ar, partCfg?.key_points_en);
  } else if (hasCourseKeyPoints) {
    keyPoints = pickLocalizedList(
      isAr,
      courseCfg?.lesson_summary?.key_points_ar,
      courseCfg?.lesson_summary?.key_points_en
    );
  } else if (legacy) {
    keyPoints = pickLocalizedList(isAr, legacy.keyPoints_ar, legacy.keyPoints_en);
  }

  let proTip: { title: string; content: string } | null = null;
  const activeProTipCfg =
    partCfg?.pro_tip !== undefined && partCfg?.pro_tip !== null
      ? partCfg.pro_tip
      : courseCfg?.lesson_summary?.pro_tip ?? null;

  if (activeProTipCfg !== null) {
    if (activeProTipCfg.enabled !== false) {
      const tipTitle = pickLocalized(isAr, activeProTipCfg.title_ar, activeProTipCfg.title_en);
      const tipContent = pickLocalized(isAr, activeProTipCfg.content_ar, activeProTipCfg.content_en);
      if (tipTitle || tipContent) {
        proTip = { title: tipTitle, content: tipContent };
      }
    }
  } else if (legacy) {
    const legacyTip = isAr ? legacy.proTip_ar : legacy.proTip_en;
    if (legacyTip?.title || legacyTip?.content) {
      proTip = { title: legacyTip.title, content: legacyTip.content };
    }
  }

  // 2. Professional Examination List (Checklist)
  const checklistEnabled =
    typeof partCfg?.checklist_enabled === 'boolean'
      ? partCfg.checklist_enabled
      : courseCfg?.examination_list?.enabled ?? true;

  const rawChecklistItems = Array.isArray(partCfg?.checklist_items)
    ? partCfg.checklist_items
    : Array.isArray(courseCfg?.examination_list?.items)
      ? courseCfg.examination_list.items
      : [];

  const checklistItems: ResolvedChecklistTask[] = rawChecklistItems
    .map((item) => ({
      title: pickLocalized(isAr, item.title_ar, item.title_en),
      desc: pickLocalized(isAr, item.desc_ar, item.desc_en),
    }))
    .filter((item) => item.title || item.desc);

  // 3. Attached Files & Charts
  const resourcesEnabled =
    typeof partCfg?.resources_enabled === 'boolean'
      ? partCfg.resources_enabled
      : courseCfg?.attached_files?.enabled ?? true;

  let resourcesItems: CourseAttachmentItem[] = [];
  if (Array.isArray(partCfg?.resources)) {
    resourcesItems = partCfg.resources;
  } else if (Array.isArray(courseCfg?.attached_files?.items)) {
    resourcesItems = courseCfg.attached_files.items;
  } else if (legacy?.resources && legacy.resources.length > 0) {
    resourcesItems = legacy.resources.map((r) => ({
      id: r.id,
      title_ar: r.title_ar,
      title_en: r.title_en,
      type: r.type === 'code' ? 'guide' : r.type,
      size: r.size,
      url: null,
    }));
  }

  // 4. Tasks & Notes
  const notesEnabled =
    typeof partCfg?.notes_enabled === 'boolean'
      ? partCfg.notes_enabled
      : courseCfg?.tasks_notes?.enabled ?? true;

  const hasPartPrompts =
    Array.isArray(partCfg?.quick_prompts_ar) || Array.isArray(partCfg?.quick_prompts_en);
  const hasCoursePrompts =
    Array.isArray(courseCfg?.tasks_notes?.quick_prompts_ar) ||
    Array.isArray(courseCfg?.tasks_notes?.quick_prompts_en);

  const quickPrompts = hasPartPrompts
    ? pickLocalizedList(isAr, partCfg?.quick_prompts_ar, partCfg?.quick_prompts_en)
    : hasCoursePrompts
      ? pickLocalizedList(
          isAr,
          courseCfg?.tasks_notes?.quick_prompts_ar,
          courseCfg?.tasks_notes?.quick_prompts_en
        )
      : [];

  return {
    summary: {
      enabled: summaryEnabled,
      sectionTitle:
        pickLocalized(isAr, courseCfg?.lesson_summary?.title_ar, courseCfg?.lesson_summary?.title_en) ||
        undefined,
      text: summaryText,
      keyPoints,
      proTip,
    },
    checklist: {
      enabled: checklistEnabled,
      sectionTitle:
        pickLocalized(
          isAr,
          courseCfg?.examination_list?.title_ar,
          courseCfg?.examination_list?.title_en
        ) || undefined,
      sectionSubtitle:
        pickLocalized(
          isAr,
          courseCfg?.examination_list?.subtitle_ar,
          courseCfg?.examination_list?.subtitle_en
        ) || undefined,
      items: checklistItems,
    },
    resources: {
      enabled: resourcesEnabled,
      sectionTitle:
        pickLocalized(isAr, courseCfg?.attached_files?.title_ar, courseCfg?.attached_files?.title_en) ||
        undefined,
      items: resourcesItems,
    },
    notes: {
      enabled: notesEnabled,
      sectionTitle:
        pickLocalized(isAr, courseCfg?.tasks_notes?.title_ar, courseCfg?.tasks_notes?.title_en) ||
        undefined,
      sectionSubtitle:
        pickLocalized(isAr, courseCfg?.tasks_notes?.subtitle_ar, courseCfg?.tasks_notes?.subtitle_en) ||
        undefined,
      quickPrompts,
    },
  };
}
