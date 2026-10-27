'use client';

import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { useAdminCmsSection, setCmsLiveDraft } from '@/hooks/admin/useAdminCms';
import { REALISTIC_TICKER_ANNOUNCEMENTS } from '@/hooks/useActivityFeed';
import { SiteShellSectionContent, TickerAnnouncementItem, HowItWorksStepItem } from '@/types/cms';
import { CmsFormLayout } from '@/components/admin/cms/CmsFormLayout';
import {
  DEFAULT_SUPPORT_EMAIL,
  SOCIAL_PLATFORMS,
  isSocialPlatformEnabled,
  resolveSocialLinks,
} from '@/lib/social-links';
import {
  Globe,
  Loader2,
  Plus,
  Trash2,
  MessageSquare,
  BookOpen,
  ScrollText,
  Trophy,
  UserPlus,
  GraduationCap,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Gauge,
  Eye,
  EyeOff,
} from 'lucide-react';

const TICKER_COUNTRY_OPTIONS = [
  { code: 'SA', labelAr: '🇸🇦 السعودية (SA)', labelEn: '🇸🇦 Saudi Arabia (SA)' },
  { code: 'AE', labelAr: '🇦🇪 الإمارات (AE)', labelEn: '🇦🇪 UAE (AE)' },
  { code: 'IQ', labelAr: '🇮🇶 العراق (IQ)', labelEn: '🇮🇶 Iraq (IQ)' },
  { code: 'QA', labelAr: '🇶🇦 قطر (QA)', labelEn: '🇶🇦 Qatar (QA)' },
  { code: 'KW', labelAr: '🇰🇼 الكويت (KW)', labelEn: '🇰🇼 Kuwait (KW)' },
  { code: 'JO', labelAr: '🇯🇴 الأردن (JO)', labelEn: '🇯🇴 Jordan (JO)' },
  { code: 'OM', labelAr: '🇴🇲 عُمان (OM)', labelEn: '🇴🇲 Oman (OM)' },
  { code: 'BH', labelAr: '🇧🇭 البحرين (BH)', labelEn: '🇧🇭 Bahrain (BH)' },
  { code: 'EG', labelAr: '🇪🇬 مصر (EG)', labelEn: '🇪🇬 Egypt (EG)' },
  { code: 'MA', labelAr: '🇲🇦 المغرب (MA)', labelEn: '🇲🇦 Morocco (MA)' },
  { code: '', labelAr: '🌐 عالمي (بدون علم دولة)', labelEn: '🌐 Global (Globe Icon)' },
] as const;

const TICKER_TYPE_OPTIONS = [
  { value: 'winner', labelAr: '🏆 فوز بجائزة نقدية (Winner)', labelEn: '🏆 Prize Winner' },
  { value: 'enrollment', labelAr: '📚 اشتراك بدورة تدريبية (Enrollment)', labelEn: '📚 Course Enrollment' },
  { value: 'joined', labelAr: '👋 انضمام مستخدم جديد (New User)', labelEn: '👋 New User Joined' },
  { value: 'countdown_alert', labelAr: '⚡ تنبيه سحب مباشر (Draw Alert)', labelEn: '⚡ Draw Alert' },
  { value: 'bulletin', labelAr: '📢 إعلان عام للمنصة (Bulletin)', labelEn: '📢 Platform Bulletin' },
] as const;

export default function AdminSiteShellCmsPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const { content, isLoading, isUpdating, isSuccess, error, updateContent, sectionData } =
    useAdminCmsSection<SiteShellSectionContent>('site_shell');

  const [formData, setFormData] = useState<SiteShellSectionContent | null>(null);

  useEffect(() => {
    if (content) {
      setFormData(content);
    }
  }, [content]);

  const handleChange = <K extends keyof SiteShellSectionContent>(
    field: K,
    value: SiteShellSectionContent[K]
  ) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [field]: value };
      setCmsLiveDraft('site_shell', next as Record<string, any>);
      return next;
    });
  };

  const handleSetAllSocialPlatformsEnabled = (enabled: boolean) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const next: SiteShellSectionContent = { ...prev };
      for (const platform of SOCIAL_PLATFORMS) {
        next[platform.cmsEnabledKey] = enabled;
        if (enabled && (!next[platform.cmsKey] || !next[platform.cmsKey]?.trim())) {
          next[platform.cmsKey] = platform.defaultUrl;
        }
      }
      setCmsLiveDraft('site_shell', next as Record<string, any>);
      return next;
    });
  };

  const handleSave = async () => {
    if (!formData) return;
    await updateContent(formData);
  };

  // Ticker helpers
  const handleAddTickerItem = (presetType: 'winner' | 'enrollment' | 'joined' | 'bulletin' = 'bulletin') => {
    if (!formData) return;
    const templates: Record<string, Omit<TickerAnnouncementItem, 'id'>> = {
      winner: {
        type: 'winner',
        country_code: 'SA',
        highlight_label_ar: 'فائز بالسحب',
        highlight_label_en: 'Prize Winner',
        text_ar: 'ماجد ع. فاز بجائزة $6,000 كاش في السحب اليومي المباشر — تذكرة #KNZ-7314',
        text_en: 'Majed A. won the $6,000 Daily Cash Prize — Ticket #KNZ-7314',
      },
      enrollment: {
        type: 'enrollment',
        country_code: 'AE',
        highlight_label_ar: 'اشتراك بدورة',
        highlight_label_en: 'Course Enrolled',
        text_ar: 'دانة م. اشتركت في الباقة الكاملة لدورة صيانة الهواتف الذكية وحصلت على 12 تذكرة سحب',
        text_en: 'Dana M. enrolled in the full Smartphones Hardware Repair bundle & received 12 draw tickets',
      },
      joined: {
        type: 'joined',
        country_code: 'QA',
        highlight_label_ar: 'انضمام جديد',
        highlight_label_en: 'New Member',
        text_ar: 'انضمام راشد ك. إلى مجتمع متدربي كَنزين وبدء الجزء المجاني الأول',
        text_en: 'Rashed K. joined the KNZiN learner community and started Free Part 1',
      },
      bulletin: {
        type: 'bulletin',
        country_code: 'IQ',
        highlight_label_ar: 'تنبيه جديد',
        highlight_label_en: 'New Alert',
        text_ar: 'نص التنبيه الإداري الجديد للنشاط المباشر',
        text_en: 'New administrative live ticker announcement text',
      },
    };
    const chosen = templates[presetType] || templates.bulletin;
    const newItem: TickerAnnouncementItem = {
      id: `ticker-${Date.now()}`,
      ...chosen,
    };
    handleChange('ticker_announcements', [newItem, ...formData.ticker_announcements]);
  };

  const handleRestoreRealisticTickerItems = () => {
    if (!formData) return;
    handleChange('ticker_announcements', [...REALISTIC_TICKER_ANNOUNCEMENTS]);
  };

  const handleMoveTickerItem = (idx: number, direction: 'up' | 'down') => {
    if (!formData) return;
    const next = [...formData.ticker_announcements];
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= next.length) return;
    const temp = next[idx];
    next[idx] = next[targetIdx];
    next[targetIdx] = temp;
    handleChange('ticker_announcements', next);
  };

  const handleRemoveTickerItem = (idx: number) => {
    if (!formData) return;
    const next = [...formData.ticker_announcements];
    next.splice(idx, 1);
    handleChange('ticker_announcements', next);
  };

  const handleUpdateTickerItem = (
    idx: number,
    field: keyof TickerAnnouncementItem,
    val: string
  ) => {
    if (!formData) return;
    const next = [...formData.ticker_announcements];
    next[idx] = { ...next[idx], [field]: val };
    handleChange('ticker_announcements', next);
  };

  const handleUpdateStepItem = (
    idx: number,
    field: keyof HowItWorksStepItem,
    val: string | number
  ) => {
    if (!formData) return;
    const next = [...(formData.how_it_works_steps || [])];
    next[idx] = { ...next[idx], [field]: val };
    handleChange('how_it_works_steps', next);
  };

  if (isLoading || !formData) {
    return (
      <AdminGuard requiredCapability="manage_platform_settings">
        <div className="p-12 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-xs text-content-secondary">
            {isAr ? 'جارِ تحميل إعدادات الواجهة العامة...' : 'Loading site shell configuration...'}
          </p>
        </div>
      </AdminGuard>
    );
  }

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <CmsFormLayout
        title={isAr ? 'الهيكل العام للمنصة (Site Shell & Global)' : 'Site Shell & Global Elements'}
        description={
          isAr
            ? 'التحكم المركزي في الشريط العلوي، شريط الأخبار، ونافذة كيف يعمل كَنزين.'
            : 'Central control for the global header, news belt ticker, and How It Works guide.'
        }
        icon={Globe}
        targetRoute="/"
        isSaving={isUpdating}
        isSaved={isSuccess}
        errorMessage={error?.message}
        updatedAt={sectionData?.updated_at}
        onSave={handleSave}
      >
        {/* 1. Global Activity Ticker */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-5" data-testid="admin-news-belt-studio">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border-subtle pb-4">
            <div>
              <h2 className="text-base font-bold text-content-primary flex items-center gap-2">
                <ScrollText className="w-5 h-5 text-primary" />
                <span>{isAr ? 'شريط الأخبار والنشاط المباشر (Live News Belt Studio)' : 'Live Activity & News Belt Studio'}</span>
              </h2>
              <p className="text-xs text-content-secondary mt-0.5">
                {isAr
                  ? 'تحكم كامل في سرعة دوران شريط الأخبار، وعناصر الفائزين والمشتركين بالدورات والمنضمين الجدد (محفوظة دائماً حتى بعد حذف البيانات التجريبية).'
                  : 'Full control over news belt scrolling speed, prize winners, course enrollments, and new member announcements (persisted independently of mock data).'}
              </p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-content-primary shrink-0">
              <input
                type="checkbox"
                checked={formData.ticker_enabled}
                onChange={(e) => handleChange('ticker_enabled', e.target.checked)}
                className="w-4 h-4 rounded text-primary focus:ring-primary"
              />
              <span>{isAr ? 'تفعيل شريط الأخبار' : 'Enable News Belt'}</span>
            </label>
          </div>

          {/* Speed & Auto-Mix Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-surface-secondary/50 border border-border-subtle">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-content-primary mb-1.5">
                <Gauge className="w-4 h-4 text-primary" />
                <span>{isAr ? 'سرعة حركة شريط الأخبار (Ticker Speed)' : 'News Belt Scrolling Speed'}</span>
              </label>
              <select
                value={formData.ticker_speed || 'normal'}
                onChange={(e) => handleChange('ticker_speed', e.target.value)}
                data-testid="ticker-speed-select"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs font-semibold text-content-primary"
              >
                <option value="slow">
                  {isAr ? 'هادئ وبطيء جداً (10 ثوانٍ لكل خبر — قراءة مريحة جداً)' : 'Relaxed / Slow (~10s per item — Easiest to read)'}
                </option>
                <option value="normal">
                  {isAr ? 'معتدل ومريح للقراءة (7.5 ثوانٍ لكل خبر — موصى به)' : 'Comfortable / Normal (~7.5s per item — Recommended)'}
                </option>
                <option value="fast">
                  {isAr ? 'نشط ومتوسط السرعة (5 ثوانٍ لكل خبر)' : 'Brisk / Fast (~5s per item)'}
                </option>
              </select>
            </div>

            <div className="flex flex-col justify-center">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-content-primary">
                <input
                  type="checkbox"
                  checked={formData.ticker_include_live_feed !== false}
                  onChange={(e) => handleChange('ticker_include_live_feed', e.target.checked)}
                  data-testid="ticker-include-live-feed-checkbox"
                  className="w-4 h-4 mt-0.5 rounded text-primary focus:ring-primary shrink-0"
                />
                <div>
                  <span className="block font-bold">
                    {isAr
                      ? 'دمج العمليات الحقيقية تلقائياً مع قائمة الشريط'
                      : 'Auto-mix real live DB enrollments & wins with this list'}
                  </span>
                  <span className="block text-[11px] text-content-secondary font-normal mt-0.5">
                    {isAr
                      ? 'عند التفعيل، يعرض الشريط القائمة أدناه بالإضافة إلى أي عملية شراء أو فوز حقيقي جديد يحدث في المنصة.'
                      : 'When enabled, the belt circles all items below plus any new real course orders or draw wins.'}
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-content-primary">
                {isAr
                  ? `عناصر شريط الأخبار المستمرة (${formData.ticker_announcements.length})`
                  : `Continuous News Belt Items (${formData.ticker_announcements.length})`}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAddTickerItem('winner')}
                  data-testid="add-ticker-winner-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold text-amber-600 dark:text-amber-400 border border-amber-500/30 transition-colors cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>{isAr ? '+ فائز بجائزة' : '+ Winner'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddTickerItem('enrollment')}
                  data-testid="add-ticker-enrollment-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 transition-colors cursor-pointer"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>{isAr ? '+ اشتراك بدورة' : '+ Course Enrolled'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddTickerItem('joined')}
                  data-testid="add-ticker-joined-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-xs font-bold text-sky-600 dark:text-sky-400 border border-sky-500/30 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isAr ? '+ انضمام مستخدم' : '+ New Member'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddTickerItem('bulletin')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated text-xs font-semibold text-primary border border-border-subtle transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? '+ إعلان عام' : '+ Custom Item'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestoreRealisticTickerItems}
                  data-testid="restore-realistic-ticker-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-secondary text-xs font-semibold text-content-secondary hover:text-content-primary border border-border-subtle transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'استعادة الـ 15 خبر الواقعية' : 'Restore 15 Realistic Items'}</span>
                </button>
              </div>
            </div>

            {formData.ticker_announcements.map((item, idx) => (
              <div
                key={item.id || idx}
                className="p-4 rounded-xl bg-surface-secondary/50 border border-border-subtle space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-content-muted">#{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveTickerItem(idx, 'up')}
                      title={isAr ? 'تحريك لأعلى' : 'Move up'}
                      className="p-1 rounded bg-surface border border-border-subtle text-content-secondary hover:text-content-primary disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === formData.ticker_announcements.length - 1}
                      onClick={() => handleMoveTickerItem(idx, 'down')}
                      title={isAr ? 'تحريك لأسفل' : 'Move down'}
                      className="p-1 rounded bg-surface border border-border-subtle text-content-secondary hover:text-content-primary disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveTickerItem(idx)}
                      className="text-xs text-rose-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer ms-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Remove'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'تصنيف الخبر ولون الشارة' : 'Category & Badge Color'}
                    </label>
                    <select
                      value={item.type || 'bulletin'}
                      onChange={(e) => handleUpdateTickerItem(idx, 'type', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary font-semibold"
                    >
                      {TICKER_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {isAr ? opt.labelAr : opt.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'علم الدولة (Flag)' : 'Country Flag'}
                    </label>
                    <select
                      value={item.country_code || ''}
                      onChange={(e) => handleUpdateTickerItem(idx, 'country_code', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                    >
                      {TICKER_COUNTRY_OPTIONS.map((c) => (
                        <option key={c.code} value={c.code}>
                          {isAr ? c.labelAr : c.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'وسم التمييز (عربي)' : 'Badge Label (AR)'}
                    </label>
                    <input
                      type="text"
                      value={item.highlight_label_ar}
                      onChange={(e) => handleUpdateTickerItem(idx, 'highlight_label_ar', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'وسم التمييز (إنجليزي)' : 'Badge Label (EN)'}
                    </label>
                    <input
                      type="text"
                      value={item.highlight_label_en}
                      onChange={(e) => handleUpdateTickerItem(idx, 'highlight_label_en', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'نص الإعلان (عربي)' : 'Announcement Text (AR)'}
                    </label>
                    <input
                      type="text"
                      value={item.text_ar}
                      onChange={(e) => handleUpdateTickerItem(idx, 'text_ar', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'نص الإعلان (إنجليزي)' : 'Announcement Text (EN)'}
                    </label>
                    <input
                      type="text"
                      value={item.text_en}
                      onChange={(e) => handleUpdateTickerItem(idx, 'text_en', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Support Email & Social Media Links (Mobile More Drawer & Footer) */}
        <div
          className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-5"
          data-testid="admin-support-social-links-section"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border-subtle pb-3">
            <div>
              <h2 className="text-base font-bold text-content-primary flex items-center gap-2">
                <Globe className="w-5 h-5 text-primary" />
                <span>
                  {isAr
                    ? 'البريد الإلكتروني للدعم وروابط التواصل الاجتماعي (Support & Social Links)'
                    : 'Support Email & Social Media Links'}
                </span>
              </h2>
              <p className="text-xs text-content-secondary mt-0.5">
                {isAr
                  ? 'تحكم كامل في إظهار أو إخفاء أي منصة تواصل اجتماعي للمستخدمين في قائمة "المزيد" للهاتف وتذييل الموقع. المنصات المعطّلة أو ذات الرابط الفارغ لا تظهر للمستخدمين.'
                  : 'Full control to enable or hide any social media platform in the mobile "More" drawer and global footer. Disabled platforms or empty URLs are hidden from users.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span
                data-testid="admin-active-social-count"
                className="text-xs font-bold text-primary tabular-nums px-2.5 py-1 rounded-lg bg-surface-secondary border border-border-subtle"
              >
                <bdi dir="ltr">
                  {resolveSocialLinks(formData).length} / {SOCIAL_PLATFORMS.length}
                </bdi>{' '}
                {isAr ? 'مفعّل' : 'Visible'}
              </span>
              <button
                type="button"
                onClick={() => handleSetAllSocialPlatformsEnabled(true)}
                data-testid="enable-all-social-btn"
                className="px-2.5 py-1.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-xs font-semibold text-content-primary transition-colors cursor-pointer"
              >
                {isAr ? 'إظهار الكل' : 'Enable All'}
              </button>
              <button
                type="button"
                onClick={() => handleSetAllSocialPlatformsEnabled(false)}
                data-testid="disable-all-social-btn"
                className="px-2.5 py-1.5 rounded-lg bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-xs font-semibold text-content-secondary hover:text-content-primary transition-colors cursor-pointer"
              >
                {isAr ? 'إخفاء الكل' : 'Disable All'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-content-secondary mb-1">
              {isAr ? 'البريد الإلكتروني للدعم الفني (Support Email)' : 'Support Email Address'}
            </label>
            <input
              type="email"
              dir="ltr"
              placeholder={DEFAULT_SUPPORT_EMAIL}
              value={formData.support_email ?? DEFAULT_SUPPORT_EMAIL}
              onChange={(e) => handleChange('support_email', e.target.value)}
              data-cms-bound-path="support_email"
              data-testid="input-support-email"
              className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary font-mono"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SOCIAL_PLATFORMS.map((platform) => {
              const PlatformIcon = platform.icon;
              const isToggleEnabled = isSocialPlatformEnabled(formData, platform);
              const rawVal = formData[platform.cmsKey];
              const rawUrl =
                typeof rawVal === 'string'
                  ? rawVal
                  : rawVal === null
                    ? ''
                    : platform.defaultUrl;
              const hasNonEmptyUrl = rawUrl.trim().length > 0;
              const isRenderedToUsers = isToggleEnabled && hasNonEmptyUrl;

              return (
                <div
                  key={platform.id}
                  data-testid={`admin-social-card-${platform.id}`}
                  className={`p-4 rounded-xl border transition-colors space-y-3 ${
                    isRenderedToUsers
                      ? 'bg-surface-secondary/50 border-border-subtle'
                      : 'bg-surface-secondary/20 border-border-subtle/60 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          isRenderedToUsers
                            ? 'bg-surface border-border-subtle text-primary'
                            : 'bg-surface/60 border-border-subtle/50 text-content-muted'
                        }`}
                      >
                        <PlatformIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-content-primary truncate">
                          {platform.label}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                            isRenderedToUsers ? 'text-emerald-500' : 'text-content-muted'
                          }`}
                        >
                          {isRenderedToUsers ? (
                            <>
                              <Eye className="w-3 h-3" />
                              <span>{isAr ? 'ظاهر للمستخدمين' : 'Visible to users'}</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" />
                              <span>
                                {!isToggleEnabled
                                  ? isAr
                                    ? 'معطّل (مخفي)'
                                    : 'Disabled (Hidden)'
                                  : isAr
                                    ? 'بدون رابط (مخفي)'
                                    : 'Empty URL (Hidden)'}
                              </span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <label
                      className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-content-primary select-none shrink-0"
                      title={
                        isAr
                          ? 'تفعيل أو تعطيل ظهور أيقونة المنصة للمستخدمين'
                          : 'Enable or disable rendering this platform icon to users'
                      }
                    >
                      <input
                        type="checkbox"
                        checked={isToggleEnabled}
                        onChange={(e) => handleChange(platform.cmsEnabledKey, e.target.checked)}
                        data-cms-bound-path={platform.cmsEnabledKey}
                        data-testid={`toggle-social-${platform.id}`}
                        className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
                      />
                      <span>{isToggleEnabled ? (isAr ? 'مفعّل' : 'Enabled') : isAr ? 'مخفي' : 'Hidden'}</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                      {isAr ? `رابط ${platform.label} (URL)` : `${platform.label} URL`}
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      placeholder={platform.defaultUrl}
                      value={rawUrl}
                      onChange={(e) => handleChange(platform.cmsKey, e.target.value)}
                      data-cms-bound-path={platform.cmsKey}
                      data-testid={`input-social-${platform.id}`}
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary font-mono disabled:opacity-60"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Footer Copyright & Legal Disclaimers */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-4">
          <h2 className="text-base font-bold text-content-primary border-b border-border-subtle pb-3">
            {isAr ? 'تذييل الموقع والنصوص القانونية (Footer & Legal)' : 'Footer & Legal Disclaimers'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'حقوق النشر (عربي)' : 'Copyright Text (AR)'}
              </label>
              <input
                type="text"
                value={formData.footer_copyright_ar}
                onChange={(e) => handleChange('footer_copyright_ar', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'حقوق النشر (إنجليزي)' : 'Copyright Text (EN)'}
              </label>
              <input
                type="text"
                value={formData.footer_copyright_en}
                onChange={(e) => handleChange('footer_copyright_en', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'إخلاء المسؤولية القانوني (عربي)' : 'Legal Disclaimer (AR)'}
              </label>
              <textarea
                rows={3}
                value={formData.footer_disclaimer_ar}
                onChange={(e) => handleChange('footer_disclaimer_ar', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'إخلاء المسؤولية القانوني (إنجليزي)' : 'Legal Disclaimer (EN)'}
              </label>
              <textarea
                rows={3}
                value={formData.footer_disclaimer_en}
                onChange={(e) => handleChange('footer_disclaimer_en', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
          </div>
        </div>

        {/* 4. How It Works 4-Step Guide Modal */}
        <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-5">
          <div className="border-b border-border-subtle pb-3">
            <h2 className="text-base font-bold text-content-primary flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              <span>
                {isAr
                  ? 'نافذة كيف تعمل منصة كَنزين؟ (How It Works 4-Step Modal)'
                  : 'How It Works 4-Step Guide Modal'}
              </span>
            </h2>
            <p className="text-xs text-content-secondary mt-0.5">
              {isAr
                ? 'تعديل عنوان ووصف وخطوات نافذة "كيف يعمل كَنزين؟" التي تفتح من البانر الرئيسي أو التذييل.'
                : 'Edit the title, subtitle, and 4 steps of the How It Works guide modal opened from the Hero secondary CTA or Footer.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان النافذة (عربي)' : 'Modal Title (AR)'}
              </label>
              <input
                type="text"
                value={formData.how_it_works_title_ar || ''}
                onChange={(e) => handleChange('how_it_works_title_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'عنوان النافذة (إنجليزي)' : 'Modal Title (EN)'}
              </label>
              <input
                type="text"
                value={formData.how_it_works_title_en || ''}
                onChange={(e) => handleChange('how_it_works_title_en', e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'الوصف الفرعي للنافذة (عربي)' : 'Modal Subtitle (AR)'}
              </label>
              <input
                type="text"
                value={formData.how_it_works_subtitle_ar || ''}
                onChange={(e) => handleChange('how_it_works_subtitle_ar', e.target.value)}
                dir="rtl"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1">
                {isAr ? 'الوصف الفرعي للنافذة (إنجليزي)' : 'Modal Subtitle (EN)'}
              </label>
              <input
                type="text"
                value={formData.how_it_works_subtitle_en || ''}
                onChange={(e) => handleChange('how_it_works_subtitle_en', e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
              />
            </div>
          </div>

          <div className="space-y-4">
            {(formData.how_it_works_steps || []).map((stepItem, idx) => (
              <div
                key={stepItem.step || idx}
                className="p-4 rounded-xl bg-surface-secondary/50 border border-border-subtle space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-primary">
                    {isAr ? `الخطوة ${idx + 1}` : `Step ${idx + 1}`}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'عنوان الخطوة (عربي)' : 'Step Title (AR)'}
                    </label>
                    <input
                      type="text"
                      value={stepItem.title_ar || ''}
                      onChange={(e) => handleUpdateStepItem(idx, 'title_ar', e.target.value)}
                      dir="rtl"
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'عنوان الخطوة (إنجليزي)' : 'Step Title (EN)'}
                    </label>
                    <input
                      type="text"
                      value={stepItem.title_en || ''}
                      onChange={(e) => handleUpdateStepItem(idx, 'title_en', e.target.value)}
                      dir="ltr"
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'وصف الخطوة (عربي)' : 'Step Description (AR)'}
                    </label>
                    <textarea
                      rows={2}
                      value={stepItem.desc_ar || ''}
                      onChange={(e) => handleUpdateStepItem(idx, 'desc_ar', e.target.value)}
                      dir="rtl"
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'وصف الخطوة (إنجليزي)' : 'Step Description (EN)'}
                    </label>
                    <textarea
                      rows={2}
                      value={stepItem.desc_en || ''}
                      onChange={(e) => handleUpdateStepItem(idx, 'desc_en', e.target.value)}
                      dir="ltr"
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'شارة الخطوة المميزة (عربي)' : 'Step Highlight Badge (AR)'}
                    </label>
                    <input
                      type="text"
                      value={stepItem.badge_ar || ''}
                      onChange={(e) => handleUpdateStepItem(idx, 'badge_ar', e.target.value)}
                      dir="rtl"
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-content-secondary mb-1">
                      {isAr ? 'شارة الخطوة المميزة (إنجليزي)' : 'Step Highlight Badge (EN)'}
                    </label>
                    <input
                      type="text"
                      value={stepItem.badge_en || ''}
                      onChange={(e) => handleUpdateStepItem(idx, 'badge_en', e.target.value)}
                      dir="ltr"
                      className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-content-primary"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CmsFormLayout>
    </AdminGuard>
  );
}
