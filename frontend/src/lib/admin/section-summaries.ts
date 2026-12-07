/**
 * Purpose: Unified plain-language Arabic & English summary registry + route matcher for all 42 Admin Dashboard pages.
 * Reused In: frontend/src/components/admin/AdminSectionSummary.tsx and frontend/src/tests/AdminSectionSummaryInvariants.test.ts.
 * Key Exports: ADMIN_SECTION_SUMMARIES, normalizeAdminPathname, resolveAdminSectionSummary.
 */

import {
  ADMIN_CMS_SECTION_SUMMARIES,
  type AdminSectionSummaryEntry,
} from './section-summaries-cms';
import { ADMIN_OPS_SECTION_SUMMARIES } from './section-summaries-ops';

export type { AdminSectionSummaryEntry };

export const ADMIN_PLATFORM_SECTION_SUMMARIES: Record<string, AdminSectionSummaryEntry> = {
  '/admin': {
    id: 'dashboard',
    routePattern: '/admin',
    titleAr: 'لوحة التحكم الرئيسية',
    titleEn: 'Admin Dashboard',
    summaryAr:
      'هذه الصفحة هي مركز العمليات السريع لإدارة منصة كنزين: تعرض مؤشرات التشغيل الحية (نسبة العمولة، طلبات السحب، جوائز الشركاء، والسحوبات النشطة)، مع اختصار مباشر لتبويب التحليلات المالية والتقارير المستقل.',
    summaryEn:
      'Your central operations home screen for KNZiN: view live operational metrics (commission rate, pending payouts, partner co-prizes, and active draws) with a direct shortcut to the dedicated Financial & Platform Analytics tab.',
    actionsAr: [
      'متابعة مؤشرات العمليات الحية (نسبة العمولة، طلبات السحب المعلقة، جوائز الشركاء، والسحوبات)',
      'الانتقال المباشر إلى تبويب التحليلات المالية لمراجعة المبيعات والتقارير اليومية وتصدير CSV',
      'الوصول السريع إلى أقسام الإدارة (الدورات، السحوبات، المستخدمين، والرقابة الأمنية)',
    ],
    actionsEn: [
      'Monitor live operational metrics (commission rate, pending payouts, co-prize queue, and active draws)',
      'Jump directly to the dedicated Financial Analytics tab for period filters, daily breakdowns, and CSV exports',
      'Navigate quickly into Courses, Draws, Users, Broadcasts, and Audit sections',
    ],
  },
  '/admin/analytics': {
    id: 'analytics',
    routePattern: '/admin/analytics',
    titleAr: 'التحليلات المالية وإحصائيات المنصة',
    titleEn: 'Financial & Platform Analytics',
    summaryAr:
      'يعرض هذا القسم الأرقام والرسوم البيانية التفصيلية لأداء المنصة: حجم المبيعات بالدولار ($)، نمو الزوار والطلبات، وأداء الدورات والشركاء عبر الزمن.',
    summaryEn:
      'View detailed charts and numbers on how KNZiN is performing, including USD revenue trends, visitor traffic, order volume, and partner performance.',
    actionsAr: [
      'مقارنة نمو المبيعات وصافي الربح وعمولات الشركاء عبر الرسوم البيانية',
      'متابعة عدد الزيارات، التسجيلات الجديدة، ومعدل إتمام الطلبات',
      'تحديد الفترات والدورات الأعلى أداءً لاتخاذ قرارات واضحة',
    ],
    actionsEn: [
      'Track USD revenue, net profit, and 40% partner commissions on trend charts',
      'Monitor site visits, new sign-ups, and completed order counts',
      'Spot top-performing periods and courses to guide business decisions',
    ],
  },
  '/admin/users': {
    id: 'users',
    routePattern: '/admin/users',
    titleAr: 'المستخدمون والصلاحيات',
    titleEn: 'Users & Permissions',
    summaryAr:
      'من هنا تبحث عن أي مستخدم مسجّل في المنصة وتتحكم في من يملك صلاحيات إدارية وما الأقسام المسموح لكل مشرف باستخدامها، بالإضافة لصلاحية المؤثرين.',
    summaryEn:
      'Search registered accounts and control which team members have admin access, which sections they can use, and who gets influencer course access.',
    actionsAr: [
      'البحث عن أي مستخدم بالاسم أو البريد الإلكتروني أو رمز الحساب',
      'منح أو سحب الصلاحيات الإدارية لكل مشرف بدقة وأمان',
      'تفعيل أو إلغاء صلاحية «مؤثر» لاستكشاف الدورات مجاناً عند الحاجة',
    ],
    actionsEn: [
      'Find any user by name, email address, or account code',
      'Grant or remove specific admin permissions for each staff member',
      'Enable or disable free course-preview access for approved influencers',
    ],
  },
  '/admin/landing': {
    id: 'cms_hub',
    routePattern: '/admin/landing',
    titleAr: 'استوديو إدارة محتوى الصفحات (CMS)',
    titleEn: 'Pages Content Studio (CMS)',
    summaryAr:
      'هذا هو المركز الرئيسي لتعديل كل النصوص والصور الظاهرة للزوار في صفحات المنصة بدون أي برمجة، مرتّبة حسب الصفحات لسهولة الوصول.',
    summaryEn:
      'Your central hub to edit headlines, descriptions, banners, and FAQs across KNZiN’s public pages without touching code.',
    actionsAr: [
      'تصفية الوحدات حسب الصفحة (الرئيسية، السحوبات، الشركاء، أو الهيكل العام)',
      'فتح أي قسم لتعديل نصوصه بالعربية والإنجليزية ومعاينته قبل الحفظ',
      'الوصول السريع لإدارة آخر 10 فائزين وروابط البث والبودكاست',
    ],
    actionsEn: [
      'Filter editing modules by public page (Home, Draws, Partners, or Global Shell)',
      'Open any section to update Arabic and English text and preview before saving',
      'Jump quickly to Last 10 Winners, FAQ items, and live-stream media editors',
    ],
  },
  '/admin/approvals': {
    id: 'approvals',
    routePattern: '/admin/approvals',
    titleAr: 'سجل الموافقات والتدقيق',
    titleEn: 'Approvals & Verification Registry',
    summaryAr:
      'هنا تُسجَّل الموافقات الرسمية المطلوبة قبل صرف الجوائز الكبرى: موافقة التحقق من هوية الفائز، وموافقة تدقيق صحة السحب، مع إمكانية مراجعتها أو سحبها.',
    summaryEn:
      'Record and manage the official verification sign-offs required for major prize releases: winner identity verification and draw integrity checks.',
    actionsAr: [
      'إصدار موافقة تحقق من الهوية لفائز أو موافقة تدقيق لسحب مكتمل',
      'تصفية ومراجعة سجل جميع القرارات والموافقات الصادرة سابقاً',
      'إلغاء أي موافقة مع تسجيل السبب إذا ظهرت مشكلة تتطلب إيقاف الصرف',
    ],
    actionsEn: [
      'Issue a winner identity approval or a draw integrity verification decision',
      'Filter and review the history of previously issued verification approvals',
      'Revoke an approval with a required reason if an issue is discovered',
    ],
  },
  '/admin/awards': {
    id: 'awards',
    routePattern: '/admin/awards',
    titleAr: 'منح التذاكر الترويجية الإدارية',
    titleEn: 'Promotional Tickets & Awards',
    summaryAr:
      'يتيح لك هذا القسم إهداء تذاكر سحب ترويجية إضافية يدوياً لمستخدم محدد (مثلاً كتعويض أو مكافأة حملة) مع كتابة سبب المنح ليُحفظ في السجل.',
    summaryEn:
      'Manually grant bonus promotional draw tickets to a specific user (for example, as support goodwill or a campaign reward) with a recorded reason.',
    actionsAr: [
      'اختيار المستخدم المستفيد وتحديد عدد التذاكر الترويجية الممنوحة',
      'كتابة سبب واضح للمنح ليُوثَّق تلقائياً في سجل الرقابة',
      'إصدار التذاكر فوراً لتظهر في حساب المستخدم ضمن السحب النشط',
    ],
    actionsEn: [
      'Pick the eligible recipient and choose how many promotional tickets to grant',
      'Enter a clear justification that is automatically saved to the audit log',
      'Issue the tickets immediately so they appear in the learner’s account',
    ],
  },
  '/admin/broadcasts': {
    id: 'broadcasts',
    routePattern: '/admin/broadcasts',
    titleAr: 'الإشعارات الجماعية والقائمة البريدية',
    titleEn: 'Broadcasts & Email Subscribers',
    summaryAr:
      'من هنا ترسل إعلانات ورسائل جماعية للمستخدمين داخل المنصة أو عبر البريد الإلكتروني حسب الفئة، وتستعرض قائمة المشتركين وتصدّرها كملف إكسل (CSV).',
    summaryEn:
      'Send in-app or email announcements to specific groups of learners and partners, inspect the subscriber list, and export contacts as a spreadsheet (CSV).',
    actionsAr: [
      'كتابة وإرسال حملة بالعربية والإنجليزية لـ 5 فئات (الجميع، المشترون، حاملو التذاكر، المسوقون)',
      'اختيار قناة الإرسال (إشعار داخل المنصة، بريد إلكتروني، أو كليهما) ومراجعة سجل الحملات',
      'تصفية قائمة المشتركين وتصديرها بضغطة واحدة بصيغة CSV متوافقة مع إكسل',
    ],
    actionsEn: [
      'Compose bilingual announcements for 5 audience groups (all learners, buyers, ticket holders, partners)',
      'Send via in-app notification, email, or both, and review past broadcast history',
      'Search and filter subscribers and export the list in one click as a CSV file',
    ],
  },
  '/admin/settings': {
    id: 'settings',
    routePattern: '/admin/settings',
    titleAr: 'إعدادات المنصة والمدفوعات',
    titleEn: 'Platform Settings & Payments',
    summaryAr:
      'يتحكم هذا القسم بالقواعد المالية والتشغيلية العامة للمنصة مثل نسبة عمولة الشركاء وحدود السحب، كما يتيح للمالك إدارة مفاتيح بوابة الدفع وإيقافها مؤقتاً عند الحاجة.',
    summaryEn:
      'Configure core financial and operational rules such as partner commission percentages and payout limits, plus Stripe payment-gateway keys and pause controls for the owner.',
    actionsAr: [
      'تعديل نسبة عمولة التسويق والحد الأدنى لطلبات السحب والحدود المالية',
      'إدارة وتحديث مفاتيح بوابة الدفع (Stripe) بأمان لصاحب المنصة',
      'إيقاف أو استئناف بوابة الدفع مؤقتاً مع توثيق كل تعديل في سجل الرقابة',
    ],
    actionsEn: [
      'Adjust affiliate commission rates, minimum payout thresholds, and financial limits',
      'Manage and update encrypted Stripe payment keys (available to the platform owner)',
      'Pause or resume the payment gateway safely with every change logged',
    ],
  },
  '/admin/audit': {
    id: 'audit',
    routePattern: '/admin/audit',
    titleAr: 'سجل العمليات والرقابة',
    titleEn: 'Security & Activity Audit Log',
    summaryAr:
      'هذا السجل يحفظ تلقائياً كل خطوة مهمة يقوم بها أي مشرف في لوحة التحكم (من غيّر ماذا ومتى) بشكل محمي لا يمكن تعديله أو حذفه لضمان الشفافية والأمان.',
    summaryEn:
      'A protected, tamper-proof history of every important action taken by admins (who did what and when) so you can always trace changes and keep the platform accountable.',
    actionsAr: [
      'البحث وتصفية العمليات الإدارية حسب المشرف أو نوع العملية أو التاريخ',
      'مراجعة تفاصيل التغييرات في الصلاحيات والمدفوعات والسحوبات والإعدادات',
      'التأكد من الشفافية الكاملة مع إخفاء تلقائي للبيانات الشخصية الحساسة',
    ],
    actionsEn: [
      'Filter recorded admin actions by staff member, action type, or date range',
      'Inspect what changed across permissions, payouts, draws, and platform settings',
      'Review activity safely with sensitive personal details automatically masked',
    ],
  },
  '/admin/features': {
    id: 'features',
    routePattern: '/admin/features',
    titleAr: 'إظهار وإخفاء الميزات للجمهور',
    titleEn: 'Feature Visibility Controls',
    summaryAr:
      'تتحكم من هنا في إظهار أو إخفاء الأقسام الترويجية (السحوبات، الجوائز، صفحة الشركاء، والتذاكر) من شاشات المتعلمين، بينما يستمر النظام بالعمل وحساب كل شيء في الخلفية.',
    summaryEn:
      'Turn promotional features (draws, prizes, the partners page, and tickets) visible or hidden on learner screens — hiding only affects what visitors see while background tracking keeps running.',
    actionsAr: [
      'إظهار أو إخفاء قسم السحوبات والجوائز أو التذاكر أو صفحة الشركاء بضغطة زر',
      'عرض المنصة كمنصة تعليمية فقط مؤقتاً دون فقدان أي بيانات أو عمولات',
      'حفظ إعدادات الظهور لتنعكس فوراً على القوائم وصفحات المتعلمين',
    ],
    actionsEn: [
      'Toggle visibility of draws, prizes, tickets, or the partners page with one switch',
      'Run the site in a learning-only view temporarily without stopping background tracking',
      'Save visibility choices to immediately update public navigation and learner pages',
    ],
  },
};

export const ADMIN_SECTION_SUMMARIES: Record<string, AdminSectionSummaryEntry> = {
  ...ADMIN_PLATFORM_SECTION_SUMMARIES,
  ...ADMIN_OPS_SECTION_SUMMARIES,
  ...ADMIN_CMS_SECTION_SUMMARIES,
};

/**
 * Strips leading locale prefix (e.g. /ar or /en), query/hash strings, and trailing slashes
 * so any admin URL maps cleanly to its canonical route key.
 */
export function normalizeAdminPathname(pathname: string | null | undefined): string {
  if (!pathname) return '';
  const withoutQuery = pathname.split(/[?#]/)[0] ?? '';
  const withoutLocale = withoutQuery.replace(/^\/(ar|en)(?=\/|$)/, '');
  const trimmed = withoutLocale.replace(/\/+$/, '');
  return trimmed || '/';
}

/**
 * Resolves the matching plain-language bilingual summary for any active Admin Dashboard route,
 * including dynamic detail pages (/admin/courses/[id] and /admin/draws/[id]).
 */
export function resolveAdminSectionSummary(
  pathname: string | null | undefined
): AdminSectionSummaryEntry | null {
  const normalized = normalizeAdminPathname(pathname);
  if (!normalized.startsWith('/admin') || normalized === '/admin/login') {
    return null;
  }

  const exactMatch = ADMIN_SECTION_SUMMARIES[normalized];
  if (exactMatch) {
    return exactMatch;
  }

  // Dynamic course detail route: /admin/courses/<id> (excluding static siblings /new and /guide)
  if (/^\/admin\/courses\/[^/]+$/.test(normalized)) {
    return ADMIN_SECTION_SUMMARIES['/admin/courses/[id]'] ?? null;
  }

  // Dynamic draw detail route: /admin/draws/<id> (excluding /new, /hall-of-fame, /media)
  if (/^\/admin\/draws\/[^/]+$/.test(normalized)) {
    return ADMIN_SECTION_SUMMARIES['/admin/draws/[id]'] ?? null;
  }

  return null;
}
