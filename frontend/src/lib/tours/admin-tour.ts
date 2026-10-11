import { TourDefinition, TourStep } from './types';
import { AdminCapability } from '@/types/admin';

export const ADMIN_TOUR_STORAGE_KEY = 'knzin_admin_tour_v1';

export const ADMIN_TOUR_STEPS: TourStep[] = [
  {
    id: 'admin-dashboard',
    targetSelector: '[data-tour="admin-dashboard-header"]',
    titleAr: 'لوحة العمليات والرقابة المشفرة',
    titleEn: 'Operations & Monitored Governance',
    descAr:
      'أهلاً بك في بيئة إدارة كَنزين. تمنحك هذه الواجهة مراقبة حية لجميع مؤشرات المنصة، السحوبات النشطة، طلبات السحب المعلقة، وحالة الجلسة المشفرة والتدقيق الرقابي.',
    descEn:
      'Welcome to the KNZiN administration workspace. Monitor live platform metrics, active draws, pending affiliate payouts, and cryptographically audited session logs.',
    placement: 'bottom',
    hintAr: 'جلسة إدارية مشفرة ومراقبة رقابياً',
    hintEn: 'Monitored & Cryptographically Audited Session',
  },
  {
    id: 'admin-courses',
    targetSelector: '[data-tour="admin-nav-courses"]',
    titleAr: 'إدارة الدورات والمناهج المهنية',
    titleEn: 'Course & Curriculum Management',
    descAr:
      'إنشاء وتحديث المناهج المهنية وأجزائها المستقلة. يمكنك رفع ملفات PDF التدريبية المعتمدة، وتفعيل أو تعطيل الفيديو لكل درس بشكل مستقل مع حفظ الروابط بأمان تام.',
    descEn:
      'Create and update vocational syllabi and modular units. Upload certified course PDFs directly from your device, and independently toggle video streams with URL preservation.',
    placement: 'end',
    requiredCapability: 'manage_platform_settings',
    hintAr: 'رفع PDF • مفتاح الفيديو المستقل • ترتيب الأجزاء',
    hintEn: 'PDF Upload • Video Control • Part Ordering',
  },
  {
    id: 'admin-cms',
    targetSelector: '[data-tour="admin-nav-landing_cms"]',
    titleAr: 'إدارة الواجهة العامة (CMS)',
    titleEn: 'Public Landing CMS Hub',
    descAr:
      'التحكم بجميع أقسام الواجهة العامة الـ 20 وتعديل النصوص والبانرات والأسئلة الشائعة مع روابط معاينة مباشرة للموقع الحقيقي لضمان دقة العرض.',
    descEn:
      'Manage all 20 sections of the public landing experience (hero, banners, ladder, FAQs) with live preview links to verify your edits instantly.',
    placement: 'end',
    requiredCapability: 'manage_platform_settings',
    hintAr: 'تعديل 20 قسماً مع معاينة حية للموقع',
    hintEn: 'Manage 20 sections with live site preview',
  },
  {
    id: 'admin-users',
    targetSelector: '[data-tour="admin-nav-users"]',
    titleAr: 'المستخدمون وتفويض الصلاحيات',
    titleEn: 'Users & Delegated Capabilities',
    descAr:
      'إدارة حسابات المشرفين وتعيين الصلاحيات الست المستقلة، مع حماية أمان صارمة تمنع قفل الحسابات الإدارية وسجل تدقيق تفصيلي لكل تفويض.',
    descEn:
      'Manage administrator accounts and allocate orthogonal administrative capabilities with strict anti-lockout safeguards and audit logs.',
    placement: 'end',
    requiredCapability: 'manage_admin_capabilities',
    hintAr: 'تفويض الصلاحيات ومنع قفل الإدارة',
    hintEn: 'Capability delegation & anti-lockout',
  },
  {
    id: 'admin-guide',
    targetSelector: '[data-tour="admin-sidebar-guide"]',
    titleAr: 'دليل المشرف وإعادة الجولة',
    titleEn: 'Admin Guide & Tour Replay',
    descAr:
      'يمكنك إعادة تشغيل هذه الجولة الإرشادية الخاصة بالمشرفين في أي وقت بضغطة زر، للتعرف على الوظائف الجديدة أو عند تحديث الصلاحيات.',
    descEn:
      'You can replay this administrator walkthrough anytime with one click to explore new back-office capabilities or refresh your workflow.',
    placement: 'top',
    hintAr: 'إعادة تشغيل دليل المشرف في أي وقت',
    hintEn: 'Replay the admin walkthrough anytime',
  },
];

export function getFilteredAdminTourSteps(capabilities: AdminCapability[]): TourStep[] {
  return ADMIN_TOUR_STEPS.filter((step) => {
    if (!step.requiredCapability) return true;
    return capabilities.includes(step.requiredCapability);
  });
}

export const ADMIN_TOUR: TourDefinition = {
  id: 'admin',
  storageKey: ADMIN_TOUR_STORAGE_KEY,
  steps: ADMIN_TOUR_STEPS,
};
