import { AdminCapability } from '@/types/admin';
import { hasCapability } from './capabilities';

export interface AdminNavItem {
  id: string;
  path: string;
  labelKey: string;
  icon: string;
  requiredCapabilities?: AdminCapability[]; // If defined, user must possess at least one
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    id: 'dashboard',
    path: '/admin',
    labelKey: 'admin.nav.dashboard',
    icon: 'LayoutDashboard',
  },
  {
    id: 'analytics',
    path: '/admin/analytics',
    labelKey: 'admin.nav.analytics',
    icon: 'BarChart3',
    requiredCapabilities: ['manage_platform_settings'],
  },
  {
    id: 'settings',
    path: '/admin/settings',
    labelKey: 'admin.nav.settings',
    icon: 'Settings',
    requiredCapabilities: ['manage_platform_settings', 'manage_payment_gateway'],
  },
  {
    id: 'affiliates',
    path: '/admin/affiliates',
    labelKey: 'admin.nav.affiliates',
    icon: 'Users',
    requiredCapabilities: ['manage_platform_settings', 'settle_affiliate_payout'],
  },
  {
    id: 'payouts',
    path: '/admin/payouts',
    labelKey: 'admin.nav.payouts',
    icon: 'BadgeDollarSign',
    requiredCapabilities: ['settle_affiliate_payout'],
  },
  {
    id: 'coprizes',
    path: '/admin/coprizes',
    labelKey: 'admin.nav.coprizes',
    icon: 'Trophy',
    requiredCapabilities: ['adjudicate_affiliate_coprize'],
  },
  {
    id: 'approvals',
    path: '/admin/approvals',
    labelKey: 'admin.nav.approvals',
    icon: 'ShieldCheck',
    requiredCapabilities: ['issue_kyc_approval', 'issue_draw_audit_approval'],
  },
  {
    id: 'draws',
    path: '/admin/draws',
    labelKey: 'admin.nav.draws',
    icon: 'Sparkles',
    requiredCapabilities: ['manage_platform_settings'],
  },
  {
    id: 'courses',
    path: '/admin/courses',
    labelKey: 'admin.nav.courses',
    icon: 'BookOpen',
    requiredCapabilities: ['manage_platform_settings'],
  },
  {
    id: 'awards',
    path: '/admin/awards',
    labelKey: 'admin.nav.awards',
    icon: 'Gift',
    requiredCapabilities: ['manage_platform_settings'],
  },
  {
    id: 'broadcasts',
    path: '/admin/broadcasts',
    labelKey: 'admin.nav.broadcasts',
    icon: 'Megaphone',
    requiredCapabilities: ['manage_platform_settings'],
  },
  {
    id: 'users',
    path: '/admin/users',
    labelKey: 'admin.nav.users',
    icon: 'UserCheck',
    requiredCapabilities: ['manage_admin_capabilities'],
  },
  {
    id: 'audit',
    path: '/admin/audit',
    labelKey: 'admin.nav.audit',
    icon: 'ScrollText',
    requiredCapabilities: ['manage_admin_capabilities'],
  },
  {
    id: 'features',
    path: '/admin/features',
    labelKey: 'admin.nav.features',
    icon: 'ToggleRight',
    requiredCapabilities: ['manage_platform_settings'],
  },
];

export const ADMIN_NAV_LABELS: Record<string, { ar: string; en: string }> = {
  dashboard: { ar: 'لوحة التحكم الإدارية', en: 'Dashboard' },
  analytics: { ar: 'التحليلات المالية والمنصة', en: 'Financial & Platform Analytics' },
  settings: { ar: 'إعدادات المنصة', en: 'Platform Settings' },
  affiliates: { ar: 'دليل المسوقين', en: 'Affiliate Oversight' },
  payouts: { ar: 'طلبات السحب', en: 'Payout Settlements' },
  coprizes: { ar: 'جوائز الشركاء (40%)', en: 'Co-Prize Adjudication' },
  approvals: { ar: 'سجل الموافقات والتدقيق', en: 'Approvals & Audit' },
  draws: { ar: 'السحوبات والجوائز', en: 'Draws & Prizes' },
  courses: { ar: 'إدارة الدورات التدريبية', en: 'Course Management' },
  awards: { ar: 'تذاكر ترويجية إدارية', en: 'Promotional Awards' },
  broadcasts: { ar: 'الإشعارات والقائمة البريدية', en: 'Broadcasts & Email Subscribers' },
  users: { ar: 'المستخدمون والصلاحيات', en: 'Users & Capabilities' },
  audit: { ar: 'سجل العمليات والرقابة', en: 'Audit Logs' },
  features: { ar: 'إظهار الميزات', en: 'Feature Visibility' },
};

export function getAdminNavLabel(id: string, locale: string): string {
  const entry = ADMIN_NAV_LABELS[id];
  if (!entry) return id;
  return locale === 'ar' ? entry.ar : entry.en;
}

// Presentation filter only. The backend (admin principal middleware plus per-route
// capability middleware) remains the authority; hiding an item never grants or removes access.
export function getVisibleAdminNavItems(capabilities: AdminCapability[]): AdminNavItem[] {
  return ADMIN_NAV_ITEMS.filter((item) => {
    if (!item.requiredCapabilities || item.requiredCapabilities.length === 0) {
      return true;
    }
    return hasCapability(capabilities, item.requiredCapabilities);
  });
}

export interface AdminNavSubItem {
  id: string;
  path: string;
  labelAr: string;
  labelEn: string;
  icon?: string;
  requiredCapabilities?: AdminCapability[];
}

export interface AdminNavGroupItem {
  id: string;
  labelAr: string;
  labelEn: string;
  icon: string;
  path?: string; // Standalone route
  subItems?: AdminNavSubItem[]; // Collapsible subpages
  requiredCapabilities?: AdminCapability[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroupItem[] = [
  {
    id: 'dashboard',
    labelAr: 'لوحة التحكم الإدارية',
    labelEn: 'Dashboard',
    icon: 'LayoutDashboard',
    path: '/admin',
  },
  {
    id: 'analytics',
    labelAr: 'التحليلات المالية والمنصة',
    labelEn: 'Financial & Platform Analytics',
    icon: 'BarChart3',
    path: '/admin/analytics',
    requiredCapabilities: ['manage_platform_settings'],
  },
  {
    id: 'users',
    labelAr: 'المستخدمون والصلاحيات',
    labelEn: 'Users & Capabilities',
    icon: 'UserCheck',
    path: '/admin/users',
    requiredCapabilities: ['manage_admin_capabilities'],
  },
  {
    id: 'courses',
    labelAr: 'إدارة الدورات التدريبية',
    labelEn: 'Course Management',
    icon: 'BookOpen',
    path: '/admin/courses',
    requiredCapabilities: ['manage_platform_settings'],
  },
  {
    id: 'landing_cms',
    labelAr: 'إدارة محتوى الصفحات (CMS)',
    labelEn: 'Pages CMS Studio',
    icon: 'Globe',
    requiredCapabilities: ['manage_platform_settings'],
    subItems: [
      {
        id: 'cms_hub',
        path: '/admin/landing',
        labelAr: 'استوديو المحتوى الشامل (CMS)',
        labelEn: 'CMS Studio Hub',
        icon: 'LayoutDashboard',
      },
      {
        id: 'hero',
        path: '/admin/landing/hero',
        labelAr: '1. الرئيسية: البانر والعداد',
        labelEn: '1. Home: Hero & Countdown',
        icon: 'Sparkles',
      },
      {
        id: 'courses_display',
        path: '/admin/landing/courses-display',
        labelAr: '1. الرئيسية: قسم الدورات',
        labelEn: '1. Home: Courses Section',
        icon: 'BookOpen',
      },
      {
        id: 'referral_faq',
        path: '/admin/landing/referral-faq',
        labelAr: '1. الرئيسية: الأسئلة الشائعة',
        labelEn: '1. Home: FAQ Accordion',
        icon: 'ScrollText',
      },
      {
        id: 'raffle_arena',
        path: '/admin/landing/raffle-arena',
        labelAr: '2. صفحة السحوبات والجوائز',
        labelEn: '2. Draws & Prizes Page',
        icon: 'Trophy',
      },
      {
        id: 'hall_of_fame_cms',
        path: '/admin/draws/hall-of-fame',
        labelAr: '2. آخر 10 فائزين ولوحة الشرف',
        labelEn: '2. Last 10 Winners & Hall of Fame',
        icon: 'Trophy',
      },
      {
        id: 'affiliate_portal',
        path: '/admin/landing/affiliate-portal',
        labelAr: '3. صفحة الشركاء 40%',
        labelEn: '3. 40% Partners Page',
        icon: 'Users',
      },
      {
        id: 'site_shell',
        path: '/admin/landing/site-shell',
        labelAr: 'الهيكل العام والشريط الإخباري',
        labelEn: 'Global Header, Ticker & Footer',
        icon: 'Globe',
      },
      {
        id: 'promotional_banner',
        path: '/admin/landing/promotional-banner',
        labelAr: 'البانر الترويجي الإضافي',
        labelEn: 'Promotional Banner',
        icon: 'Gift',
      },
      {
        id: 'legal_compliance',
        path: '/admin/landing/legal-compliance',
        labelAr: 'النصوص القانونية والامتثال',
        labelEn: 'Legal & Compliance',
        icon: 'ShieldCheck',
      },
    ],
  },
  {
    id: 'affiliates_group',
    labelAr: 'نظام الشركاء والإحالات',
    labelEn: 'Affiliate & Referral',
    icon: 'Users',
    requiredCapabilities: ['manage_platform_settings', 'settle_affiliate_payout'],
    subItems: [
      {
        id: 'affiliates_oversight',
        path: '/admin/affiliates',
        labelAr: 'دليل المسوقين والرقابة',
        labelEn: 'Affiliate Oversight',
        icon: 'Users',
      },
      {
        id: 'affiliates_content',
        path: '/admin/affiliates/content',
        labelAr: 'محتوى صفحة الشركاء (40%)',
        labelEn: '40% Partner Page Content',
        icon: 'Globe',
      },
    ],
  },
  {
    id: 'draws_group',
    labelAr: 'إدارة السحوبات والنتائج',
    labelEn: 'Draw Management',
    icon: 'Sparkles',
    requiredCapabilities: ['manage_platform_settings', 'issue_kyc_approval'],
    subItems: [
      {
        id: 'winner_claims',
        path: '/admin/winner-claims',
        labelAr: 'طلبات الفائزين والردود والسحب الآلي',
        labelEn: 'Winner Claims, Responses & Auto-Draw',
        icon: 'ShieldCheck',
        requiredCapabilities: ['manage_platform_settings', 'issue_kyc_approval'],
      },
      {
        id: 'draws_prizes',
        path: '/admin/draws',
        labelAr: 'السحوبات والجوائز (التحكم الحي)',
        labelEn: 'Draws & Prizes Switchboard',
        icon: 'Sparkles',
        requiredCapabilities: ['manage_platform_settings'],
      },
      {
        id: 'hall_of_fame',
        path: '/admin/draws/hall-of-fame',
        labelAr: 'إدارة آخر 10 فائزين ولوحة الشرف',
        labelEn: 'Last 10 Winners & Hall of Fame',
        icon: 'Trophy',
        requiredCapabilities: ['manage_platform_settings'],
      },
      {
        id: 'draws_media',
        path: '/admin/draws/media',
        labelAr: 'البودكاست والبث المباشر',
        labelEn: 'Watch Live & Podcast',
        icon: 'Globe',
        requiredCapabilities: ['manage_platform_settings'],
      },
    ],
  },
  {
    id: 'payouts',
    labelAr: 'طلبات السحب',
    labelEn: 'Payout Settlements',
    icon: 'BadgeDollarSign',
    path: '/admin/payouts',
    requiredCapabilities: ['settle_affiliate_payout'],
  },
  {
    id: 'coprizes',
    labelAr: 'جوائز الشركاء (40%)',
    labelEn: 'Co-Prize Adjudication',
    icon: 'Trophy',
    path: '/admin/coprizes',
    requiredCapabilities: ['adjudicate_affiliate_coprize'],
  },
  {
    id: 'approvals',
    labelAr: 'سجل الموافقات والتدقيق',
    labelEn: 'Approvals & Audit',
    icon: 'ShieldCheck',
    path: '/admin/approvals',
    requiredCapabilities: ['issue_kyc_approval', 'issue_draw_audit_approval'],
  },
  {
    id: 'awards',
    labelAr: 'تذاكر ترويجية إدارية',
    labelEn: 'Promotional Awards',
    icon: 'Gift',
    path: '/admin/awards',
    requiredCapabilities: ['manage_platform_settings'],
  },
  {
    id: 'broadcasts',
    labelAr: 'الإشعارات والقائمة البريدية',
    labelEn: 'Broadcasts & Email Subscribers',
    icon: 'Megaphone',
    path: '/admin/broadcasts',
    requiredCapabilities: ['manage_platform_settings'],
  },
  {
    id: 'settings',
    labelAr: 'إعدادات المنصة وبوابة الدفع',
    labelEn: 'Platform & Payment Settings',
    icon: 'Settings',
    path: '/admin/settings',
    requiredCapabilities: ['manage_platform_settings', 'manage_payment_gateway'],
  },
  {
    id: 'audit',
    labelAr: 'سجل العمليات والرقابة',
    labelEn: 'Audit Logs',
    icon: 'ScrollText',
    path: '/admin/audit',
    requiredCapabilities: ['manage_admin_capabilities'],
  },
  {
    id: 'features',
    labelAr: 'إظهار الميزات',
    labelEn: 'Feature Visibility',
    icon: 'ToggleRight',
    path: '/admin/features',
    requiredCapabilities: ['manage_platform_settings'],
  },
];

export function getVisibleAdminNavGroups(capabilities: AdminCapability[]): AdminNavGroupItem[] {
  return ADMIN_NAV_GROUPS.filter((group) => {
    if (!group.requiredCapabilities || group.requiredCapabilities.length === 0) {
      return true;
    }
    return hasCapability(capabilities, group.requiredCapabilities);
  }).map((group) => {
    if (!group.subItems) {
      return group;
    }
    const visibleSubItems = group.subItems.filter((sub) => {
      if (!sub.requiredCapabilities || sub.requiredCapabilities.length === 0) {
        return true;
      }
      return hasCapability(capabilities, sub.requiredCapabilities);
    });
    return {
      ...group,
      subItems: visibleSubItems,
    };
  });
}
