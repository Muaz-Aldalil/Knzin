'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useLocale } from 'next-intl';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { apiClient, getApiBaseUrl } from '@/lib/api-client';
import { formatDate } from '@/lib/admin/format';
import {
  Megaphone,
  Users,
  Search,
  Download,
  Send,
  Loader2,
  Mail,
  Bell,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export type AudienceSegment =
  | 'all_learners'
  | 'course_buyers'
  | 'ticket_holders'
  | 'active_draw_ticket_holders'
  | 'affiliates';

export type BroadcastChannel = 'in_app' | 'email';

export interface BroadcastHistoryItem {
  id: string;
  title_ar: string;
  title_en: string;
  body_ar: string;
  body_en: string;
  target_segment: AudienceSegment;
  channels: BroadcastChannel[];
  sent_count: number;
  admin_email?: string | null;
  created_at?: string | null;
}

export interface SubscriberItem {
  id: string;
  learner_code: string;
  email: string;
  display_name: string | null;
  status: string;
  marketing_subscribed: boolean;
  active_tickets_count: number;
  total_tickets_count: number;
  completed_orders_count: number;
  total_spent_cents: number;
  total_spent_usd: string;
  is_affiliate: boolean;
  created_at?: string | null;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  segment?: AudienceSegment;
}

const SEGMENT_DEFINITIONS: Array<{
  key: AudienceSegment;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
}> = [
  {
    key: 'all_learners',
    labelAr: 'جميع المتعلمين',
    labelEn: 'All Learners',
    descAr: 'كافة حسابات المتعلمين النشطة',
    descEn: 'All active learner accounts',
  },
  {
    key: 'course_buyers',
    labelAr: 'مشترو الدورات',
    labelEn: 'Course Buyers',
    descAr: 'المشترون لجزء ($2) أو باقة ($10)',
    descEn: 'Buyers of a $2 part or $10 bundle',
  },
  {
    key: 'ticket_holders',
    labelAr: 'حاملو التذاكر',
    labelEn: 'All Ticket Holders',
    descAr: 'حاملو تذاكر السحب الترويجية الحقيقية',
    descEn: 'Holders of real promotional draw tickets',
  },
  {
    key: 'active_draw_ticket_holders',
    labelAr: 'تذاكر السحب النشطة',
    labelEn: 'Active Draw Ticket Holders',
    descAr: 'حاملو التذاكر الفعالة في السحوبات الجارية',
    descEn: 'Holders of active tickets in current draws',
  },
  {
    key: 'affiliates',
    labelAr: 'المسوقون بالعمولة',
    labelEn: 'Affiliates',
    descAr: 'شركاء النجاح في برنامج الـ 40% الفوري',
    descEn: 'Partners in the 40% instant commission program',
  },
];

export default function AdminBroadcastsPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();

  const [activeTab, setActiveTab] = useState<'compose' | 'subscribers'>('compose');

  // Tab 1: Compose & History state
  const [targetSegment, setTargetSegment] = useState<AudienceSegment>('all_learners');
  const [channels, setChannels] = useState<BroadcastChannel[]>(['in_app', 'email']);
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [bodyAr, setBodyAr] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [isSending, setIsSending] = useState(false);

  const [broadcastHistory, setBroadcastHistory] = useState<BroadcastHistoryItem[]>([]);
  const [historyMeta, setHistoryMeta] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
  });
  const [historyPage, setHistoryPage] = useState(1);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  // Tab 2: Subscribers & CSV state
  const [selectedSubscriberSegment, setSelectedSubscriberSegment] =
    useState<AudienceSegment>('all_learners');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [subscribersPage, setSubscribersPage] = useState(1);
  const [subscribers, setSubscribers] = useState<SubscriberItem[]>([]);
  const [segmentCounts, setSegmentCounts] = useState<Record<AudienceSegment, number>>({
    all_learners: 0,
    course_buyers: 0,
    ticket_holders: 0,
    active_draw_ticket_holders: 0,
    affiliates: 0,
  });
  const [subscribersMeta, setSubscribersMeta] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
  });
  const [isLoadingSubscribers, setIsLoadingSubscribers] = useState(true);
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  const getSegmentLabel = (seg: AudienceSegment): string => {
    const found = SEGMENT_DEFINITIONS.find((s) => s.key === seg);
    if (!found) return seg;
    return isAr ? found.labelAr : found.labelEn;
  };

  const fetchBroadcastHistory = useCallback(async (pageNum: number) => {
    setIsLoadingHistory(true);
    try {
      const token =
        typeof window !== 'undefined' ? localStorage.getItem('knzin_auth_token') : null;
      const res = await fetch(
        `${getApiBaseUrl()}/admin/notifications/broadcasts?page=${pageNum}&per_page=10`,
        {
          headers: {
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = await res.json();
      setBroadcastHistory(Array.isArray(json.data) ? json.data : []);
      if (json.meta) {
        setHistoryMeta(json.meta);
      }
    } catch {
      setBroadcastHistory([]);
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  const fetchSubscribers = useCallback(
    async (segment: AudienceSegment, search: string, pageNum: number) => {
      setIsLoadingSubscribers(true);
      try {
        const params = new URLSearchParams({
          segment,
          page: String(pageNum),
          per_page: '20',
        });
        if (search.trim() !== '') {
          params.set('search', search.trim());
        }
        const data = await apiClient<{
          subscribers: SubscriberItem[];
          segment_counts: Record<AudienceSegment, number>;
          meta: PaginationMeta;
        }>(`/admin/notifications/subscribers?${params.toString()}`);

        setSubscribers(Array.isArray(data?.subscribers) ? data.subscribers : []);
        if (data?.segment_counts) {
          setSegmentCounts((prev) => ({ ...prev, ...data.segment_counts }));
        }
        if (data?.meta) {
          setSubscribersMeta(data.meta);
        }
      } catch {
        setSubscribers([]);
      } finally {
        setIsLoadingSubscribers(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchBroadcastHistory(historyPage);
  }, [fetchBroadcastHistory, historyPage]);

  useEffect(() => {
    fetchSubscribers(selectedSubscriberSegment, activeSearch, subscribersPage);
  }, [fetchSubscribers, selectedSubscriberSegment, activeSearch, subscribersPage]);

  const toggleChannel = (channel: BroadcastChannel) => {
    setChannels((prev) => {
      if (prev.includes(channel)) {
        if (prev.length === 1) return prev; // Keep at least one channel active
        return prev.filter((c) => c !== channel);
      }
      return [...prev, channel];
    });
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleAr.trim() || !titleEn.trim() || !bodyAr.trim() || !bodyEn.trim()) {
      showError(
        isAr
          ? 'يرجى إدخال العنوان ونص الرسالة باللغتين العربية والإنجليزية.'
          : 'Please provide both Arabic and English title and body fields.'
      );
      return;
    }

    setIsSending(true);
    try {
      const result = await apiClient<{
        broadcast_id: string;
        sent_count: number;
        target_segment: AudienceSegment;
        channels: BroadcastChannel[];
      }>('/admin/notifications/broadcast', {
        method: 'POST',
        body: JSON.stringify({
          title_ar: titleAr.trim(),
          title_en: titleEn.trim(),
          body_ar: bodyAr.trim(),
          body_en: bodyEn.trim(),
          target_segment: targetSegment,
          channels,
        }),
      });

      setTitleAr('');
      setTitleEn('');
      setBodyAr('');
      setBodyEn('');
      showSuccess(
        isAr
          ? `تم إرسال الحملة بنجاح إلى ${result.sent_count} مستلم في شريحة (${getSegmentLabel(targetSegment)}).`
          : `Broadcast dispatched to ${result.sent_count} recipients in segment (${getSegmentLabel(targetSegment)}).`
      );
      fetchBroadcastHistory(1);
    } catch (err: any) {
      showError(
        err?.message ||
          (isAr ? 'تعذر إرسال الحملة البريدية.' : 'Failed to dispatch broadcast campaign.')
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubscriberSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubscribersPage(1);
    setActiveSearch(searchInput);
  };

  const handleSelectSegmentCard = (seg: AudienceSegment) => {
    setSelectedSubscriberSegment(seg);
    setSubscribersPage(1);
  };

  const handleExportCsv = async () => {
    setIsExportingCsv(true);
    try {
      const token =
        typeof window !== 'undefined' ? localStorage.getItem('knzin_auth_token') : null;
      const params = new URLSearchParams({
        segment: selectedSubscriberSegment,
      });
      if (activeSearch.trim() !== '') {
        params.set('search', activeSearch.trim());
      }

      const response = await fetch(
        `${getApiBaseUrl()}/admin/notifications/subscribers/export?${params.toString()}`,
        {
          method: 'GET',
          headers: {
            Accept: 'text/csv',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      link.href = downloadUrl;
      link.download = `knzin-subscribers-${selectedSubscriberSegment}-${dateStr}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      showSuccess(
        isAr
          ? `تم تصدير قائمة المشتركين (${getSegmentLabel(selectedSubscriberSegment)}) بصيغة CSV بنجاح.`
          : `Exported (${getSegmentLabel(selectedSubscriberSegment)}) subscriber list to CSV.`
      );
    } catch (err: any) {
      showError(
        err?.message ||
          (isAr ? 'تعذر تصدير ملف المشتركين CSV.' : 'Failed to export subscribers CSV.')
      );
    } finally {
      setIsExportingCsv(false);
    }
  };

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <div
        className="space-y-6 bg-app-bg text-content-primary font-sans"
        style={{ fontFamily: 'var(--font-tajawal), sans-serif' }}
        data-testid="admin-broadcasts-page"
      >
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-surface border border-border-subtle rounded-2xl p-6">
          <div>
            <h1 className="text-2xl font-bold text-content-primary flex items-center gap-3">
              <Megaphone className="w-7 h-7 text-primary shrink-0" aria-hidden="true" />
              <span>
                {isAr
                  ? 'الإشعارات الجماعية والقائمة البريدية'
                  : 'Broadcasts & Email Subscribers'}
              </span>
            </h1>
            <p className="text-sm text-content-secondary mt-1.5">
              {isAr
                ? 'إرسال حملات بريدية وإشعارات داخل المنصة لـ 5 شرائح مستهدفة، مع استعراض وتصدير قائمة المشتركين بصيغة CSV.'
                : 'Send targeted in-app and email announcements across 5 audience segments and export subscriber directories to CSV.'}
            </p>
          </div>
        </div>

        {/* 2-Tab Workspace */}
        <Tabs
          defaultValue="compose"
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as 'compose' | 'subscribers')}
          className="space-y-6"
        >
          <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex min-h-11 bg-surface-secondary border border-border-subtle rounded-xl p-1">
            <TabsTrigger
              value="compose"
              data-testid="tab-trigger-compose"
              className="min-h-11 px-4 text-xs sm:text-sm font-bold cursor-pointer"
            >
              {isAr ? 'إرسال حملة وسجل الإشعارات' : 'Compose & History'}
            </TabsTrigger>
            <TabsTrigger
              value="subscribers"
              data-testid="tab-trigger-subscribers"
              className="min-h-11 px-4 text-xs sm:text-sm font-bold cursor-pointer"
            >
              {isAr ? 'قائمة المشتركين وتصدير CSV' : 'Email Subscribers & CSV Export'}
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: COMPOSE & HISTORY */}
          <TabsContent value="compose" className="space-y-6">
            <form
              onSubmit={handleSendBroadcast}
              className="bg-surface border border-border-subtle rounded-2xl p-6 space-y-6"
              data-testid="broadcast-compose-form"
            >
              <div>
                <h2 className="text-lg font-bold text-content-primary">
                  {isAr ? 'إنشاء حملة إشعار وبريد جماعي جديدة' : 'Compose Segmented Broadcast'}
                </h2>
                <p className="text-xs text-content-secondary mt-1">
                  {isAr
                    ? 'حدد الشريحة المستهدفة وقنوات الإرسال، ثم أدخل عنوان ومحتوى الرسالة باللغتين العربية والإنجليزية.'
                    : 'Select your target segment and delivery channels, then enter the bilingual subject and message body.'}
                </p>
              </div>

              {/* 5 Audience Segments Selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-content-primary block">
                  {isAr ? 'الشريحة المستهدفة (5 شرائح):' : 'Target Audience Segment (5 Segments):'}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {SEGMENT_DEFINITIONS.map((seg) => {
                    const isSelected = targetSegment === seg.key;
                    const count = segmentCounts[seg.key] ?? 0;
                    return (
                      <button
                        key={seg.key}
                        type="button"
                        onClick={() => setTargetSegment(seg.key)}
                        data-testid={`compose-segment-${seg.key}`}
                        className={`min-h-11 p-3.5 rounded-xl border text-start transition-colors cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-surface-secondary border-primary text-content-primary'
                            : 'bg-surface-secondary border-border-subtle text-content-secondary hover:text-content-primary'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-content-primary">
                            {isAr ? seg.labelAr : seg.labelEn}
                          </span>
                          <span className="text-xs font-mono tabular-nums text-primary font-bold">
                            {count}
                          </span>
                        </div>
                        <span className="text-[11px] text-content-secondary mt-1.5 line-clamp-1">
                          {isAr ? seg.descAr : seg.descEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Delivery Channels Checkboxes */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-content-primary block">
                  {isAr ? 'قنوات الإرسال:' : 'Delivery Channels:'}
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    className="min-h-11 px-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle flex items-center gap-3 cursor-pointer text-xs font-bold text-content-primary"
                    data-testid="channel-checkbox-in_app"
                  >
                    <input
                      type="checkbox"
                      checked={channels.includes('in_app')}
                      onChange={() => toggleChannel('in_app')}
                      className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                    />
                    <Bell className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <span>
                      {isAr ? 'إشعار داخل المنصة (In-App)' : 'In-App Notification (in_app)'}
                    </span>
                  </label>

                  <label
                    className="min-h-11 px-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle flex items-center gap-3 cursor-pointer text-xs font-bold text-content-primary"
                    data-testid="channel-checkbox-email"
                  >
                    <input
                      type="checkbox"
                      checked={channels.includes('email')}
                      onChange={() => toggleChannel('email')}
                      className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                    />
                    <Mail className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <span>
                      {isAr ? 'رسالة بريد إلكتروني (Email)' : 'Email Broadcast (email)'}
                    </span>
                  </label>
                </div>
              </div>

              {/* Bilingual Title & Body Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-content-primary block mb-1.5">
                    {isAr ? 'عنوان الإشعار / البريد (بالعربية):' : 'Arabic Subject / Title:'}
                  </label>
                  <input
                    type="text"
                    required
                    dir="rtl"
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    placeholder="مثال: انطلاق السحب الشهري الكبير بقيمة $100,000"
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden text-start"
                    data-testid="input-broadcast-title-ar"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-content-primary block mb-1.5">
                    {isAr ? 'عنوان الإشعار / البريد (بالإنجليزية):' : 'English Subject / Title:'}
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    placeholder="e.g. $100,000 Monthly Grand Draw Starting Soon"
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden text-start"
                    data-testid="input-broadcast-title-en"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-content-primary block mb-1.5">
                    {isAr ? 'محتوى الرسالة (بالعربية):' : 'Arabic Message Body:'}
                  </label>
                  <textarea
                    required
                    rows={4}
                    dir="rtl"
                    value={bodyAr}
                    onChange={(e) => setBodyAr(e.target.value)}
                    placeholder="أدخل نص الرسالة أو الإعلان الموجه للمتعلمين..."
                    className="w-full p-3.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden text-start"
                    data-testid="input-broadcast-body-ar"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-content-primary block mb-1.5">
                    {isAr ? 'محتوى الرسالة (بالإنجليزية):' : 'English Message Body:'}
                  </label>
                  <textarea
                    required
                    rows={4}
                    dir="ltr"
                    value={bodyEn}
                    onChange={(e) => setBodyEn(e.target.value)}
                    placeholder="Enter announcement message for learners..."
                    className="w-full p-3.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden text-start"
                    data-testid="input-broadcast-body-en"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isSending}
                  data-testid="btn-send-broadcast"
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold min-h-11 px-6 py-2.5 rounded-xl text-sm flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSending ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{isAr ? 'إرسال الحملة الآن' : 'Send Campaign Now'}</span>
                </button>
              </div>
            </form>

            {/* Broadcast History Table */}
            <div
              className="bg-surface border border-border-subtle rounded-2xl overflow-hidden"
              data-testid="broadcast-history-section"
            >
              <div className="p-5 border-b border-border-subtle flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-content-primary">
                    {isAr ? 'سجل الحملات البريدية والإشعارات المرسلة' : 'Sent Broadcast History'}
                  </h3>
                  <p className="text-xs text-content-secondary mt-0.5">
                    {isAr
                      ? 'سجل الحملات الجماعية الموثقة مع الشريحة المستهدفة وعدد المستلمين الفعليين.'
                      : 'Audit record of dispatched campaigns with target segment and recipient count.'}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-content-secondary">
                  {historyMeta.total}
                </span>
              </div>

              {isLoadingHistory ? (
                <div className="p-10 flex items-center justify-center text-content-secondary text-sm gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" aria-hidden="true" />
                  <span>{isAr ? 'جاري تحميل السجل...' : 'Loading broadcast history...'}</span>
                </div>
              ) : broadcastHistory.length === 0 ? (
                <div className="p-10 text-center text-sm text-content-secondary">
                  {isAr
                    ? 'لم يتم إرسال أي حملات جماعية بعد.'
                    : 'No broadcast campaigns have been dispatched yet.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-start border-collapse">
                    <thead>
                      <tr className="bg-surface-secondary border-b border-border-subtle text-xs font-bold text-content-secondary">
                        <th className="py-3.5 ps-5 pe-3 text-start">
                          {isAr ? 'العنوان' : 'Subject / Title'}
                        </th>
                        <th className="py-3.5 px-3 text-start">
                          {isAr ? 'الشريحة المستهدفة' : 'Target Segment'}
                        </th>
                        <th className="py-3.5 px-3 text-start">
                          {isAr ? 'القنوات' : 'Channels'}
                        </th>
                        <th className="py-3.5 px-3 text-start">
                          {isAr ? 'عدد المستلمين' : 'Recipients'}
                        </th>
                        <th className="py-3.5 ps-3 pe-5 text-end">
                          {isAr ? 'تاريخ الإرسال' : 'Sent At'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle text-sm">
                      {broadcastHistory.map((item) => {
                        const displayTitle = isAr ? item.title_ar : item.title_en;
                        return (
                          <tr
                            key={item.id}
                            className="hover:bg-surface-secondary transition-colors"
                          >
                            <td className="py-3.5 ps-5 pe-3 text-start">
                              <div
                                className="max-w-[180px] truncate font-medium text-content-primary"
                                title={displayTitle}
                              >
                                {displayTitle}
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-start">
                              <span className="text-xs font-medium text-content-secondary">
                                {getSegmentLabel(item.target_segment)}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-start">
                              <span className="text-xs font-mono text-content-secondary">
                                {(item.channels || []).join(' + ')}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-start">
                              <bdi
                                dir="ltr"
                                className="inline-block font-mono tabular-nums text-xs text-content-primary"
                              >
                                {item.sent_count}
                              </bdi>
                            </td>
                            <td className="py-3.5 ps-3 pe-5 text-end">
                              <span className="text-xs font-mono text-content-secondary">
                                {item.created_at ? formatDate(item.created_at, locale) : '-'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {historyMeta.last_page > 1 && (
                <div className="p-4 border-t border-border-subtle flex items-center justify-between">
                  <span className="text-xs text-content-secondary font-mono tabular-nums">
                    {isAr
                      ? `صفحة ${historyMeta.current_page} من ${historyMeta.last_page}`
                      : `Page ${historyMeta.current_page} of ${historyMeta.last_page}`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={historyPage <= 1}
                      onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                      className="min-h-11 px-3 rounded-xl bg-surface-secondary border border-border-subtle text-xs font-bold text-content-primary disabled:opacity-40 cursor-pointer flex items-center gap-1"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      <span>{isAr ? 'السابق' : 'Prev'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={historyPage >= historyMeta.last_page}
                      onClick={() =>
                        setHistoryPage((p) => Math.min(historyMeta.last_page, p + 1))
                      }
                      className="min-h-11 px-3 rounded-xl bg-surface-secondary border border-border-subtle text-xs font-bold text-content-primary disabled:opacity-40 cursor-pointer flex items-center gap-1"
                    >
                      <span>{isAr ? 'التالي' : 'Next'}</span>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* TAB 2: EMAIL SUBSCRIBERS & CSV EXPORT */}
          <TabsContent value="subscribers" className="space-y-6">
            {/* 5 Clickable Segment KPI Cards */}
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
              data-testid="subscriber-segment-kpis"
            >
              {SEGMENT_DEFINITIONS.map((seg) => {
                const isSelected = selectedSubscriberSegment === seg.key;
                const count = segmentCounts[seg.key] ?? 0;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    onClick={() => handleSelectSegmentCard(seg.key)}
                    data-testid={`subscriber-segment-pill-${seg.key}`}
                    className={`min-h-11 p-4 rounded-2xl border text-start transition-colors cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-surface border-primary text-content-primary'
                        : 'bg-surface-secondary border-border-subtle text-content-secondary hover:text-content-primary'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-content-primary">
                        {isAr ? seg.labelAr : seg.labelEn}
                      </span>
                      <Users className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    </div>
                    <div className="mt-3 flex items-baseline justify-between">
                      <bdi
                        dir="ltr"
                        className="inline-block font-mono tabular-nums text-xl font-extrabold text-content-primary"
                      >
                        {count}
                      </bdi>
                      <span className="text-[11px] text-content-secondary">
                        {isAr ? 'مشترك' : 'users'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Search & CSV Export Toolbar */}
            <div className="bg-surface border border-border-subtle rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <form
                onSubmit={handleSubscriberSearchSubmit}
                className="flex flex-1 items-center gap-2"
              >
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-content-secondary absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder={
                      isAr
                        ? 'ابحث بالبريد الإلكتروني أو الاسم أو رمز المتعلم...'
                        : 'Search by email, name, or learner code...'
                    }
                    className="w-full min-h-11 ps-10 pe-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden text-start"
                    data-testid="input-subscriber-search"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-11 px-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-xs font-bold text-content-primary hover:border-primary cursor-pointer"
                  data-testid="btn-subscriber-search"
                >
                  {isAr ? 'بحث' : 'Search'}
                </button>
              </form>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={isExportingCsv}
                data-testid="btn-export-subscribers-csv"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold min-h-11 px-5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isExportingCsv ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {isAr ? 'تصدير القائمة بصيغة CSV' : 'Export Segment CSV'}
                </span>
              </button>
            </div>

            {/* Responsive Subscriber Data Table */}
            <div
              className="bg-surface border border-border-subtle rounded-2xl overflow-hidden"
              data-testid="subscribers-table-container"
            >
              <div className="p-5 border-b border-border-subtle flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-content-primary">
                    {isAr
                      ? `قائمة المشتركين - ${getSegmentLabel(selectedSubscriberSegment)}`
                      : `Subscriber Directory - ${getSegmentLabel(selectedSubscriberSegment)}`}
                  </h3>
                  <p className="text-xs text-content-secondary mt-0.5">
                    {isAr
                      ? 'جميع المبالغ معروضة بالدولار الأمريكي ($ USD) وفق السجل المالي المعتمد.'
                      : 'All monetary figures are displayed in USD ($).'}
                  </p>
                </div>
                <bdi
                  dir="ltr"
                  className="inline-block font-mono tabular-nums text-xs text-content-secondary"
                >
                  {subscribersMeta.total}
                </bdi>
              </div>

              {isLoadingSubscribers ? (
                <div className="p-10 flex items-center justify-center text-content-secondary text-sm gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" aria-hidden="true" />
                  <span>
                    {isAr ? 'جاري تحميل قائمة المشتركين...' : 'Loading subscriber directory...'}
                  </span>
                </div>
              ) : subscribers.length === 0 ? (
                <div className="p-10 text-center text-sm text-content-secondary">
                  {isAr
                    ? 'لا يوجد مشتركون مطابقون لمعايير البحث أو الشريحة المحددة.'
                    : 'No subscribers match the selected segment or search filter.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-start border-collapse">
                    <thead>
                      <tr className="bg-surface-secondary border-b border-border-subtle text-xs font-bold text-content-secondary">
                        <th className="py-3.5 ps-5 pe-3 text-start">
                          {isAr ? 'رمز المتعلم' : 'Learner Code'}
                        </th>
                        <th className="py-3.5 px-3 text-start">
                          {isAr ? 'الاسم' : 'Display Name'}
                        </th>
                        <th className="py-3.5 px-3 text-start">
                          {isAr ? 'البريد الإلكتروني' : 'Email'}
                        </th>
                        <th className="py-3.5 px-3 text-start">
                          {isAr ? 'حالة الحساب' : 'Account Status'}
                        </th>
                        <th className="py-3.5 px-3 text-start">
                          {isAr ? 'التذاكر النشطة' : 'Active Tickets'}
                        </th>
                        <th className="py-3.5 px-3 text-start">
                          {isAr ? 'الطلبات المكتملة' : 'Completed Orders'}
                        </th>
                        <th className="py-3.5 ps-3 pe-5 text-end">
                          {isAr ? 'إجمالي المشتريات ($)' : 'Total Spent ($)'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle text-sm">
                      {subscribers.map((sub) => {
                        const fullName = sub.display_name || '-';
                        const isActiveAccount = sub.status === 'active';
                        return (
                          <tr
                            key={sub.id}
                            className="hover:bg-surface-secondary transition-colors"
                          >
                            <td className="py-3.5 ps-5 pe-3 text-start">
                              <bdi
                                dir="ltr"
                                className="inline-block text-xs font-mono tabular-nums text-content-secondary"
                              >
                                {sub.learner_code}
                              </bdi>
                            </td>
                            <td className="py-3.5 px-3 text-start">
                              <div
                                className="max-w-[180px] truncate text-sm font-medium text-content-primary"
                                title={fullName}
                              >
                                {fullName}
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-start">
                              <div
                                className="max-w-[180px] truncate text-xs font-mono text-content-primary"
                                title={sub.email}
                              >
                                <bdi dir="ltr" className="inline-block font-mono tabular-nums">
                                  {sub.email}
                                </bdi>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-start">
                              <div className="inline-flex items-center gap-2">
                                <span
                                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                    isActiveAccount ? 'bg-emerald-400' : 'bg-amber-400'
                                  }`}
                                  aria-hidden="true"
                                />
                                <span className="text-xs font-medium text-content-secondary">
                                  {sub.marketing_subscribed
                                    ? isAr
                                      ? 'مشترك بالبريد'
                                      : 'Subscribed'
                                    : isAr
                                      ? 'ملغى الاشتراك'
                                      : 'Opted Out'}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-start">
                              <bdi
                                dir="ltr"
                                className="inline-block text-xs font-mono tabular-nums text-content-secondary"
                              >
                                {sub.active_tickets_count}
                              </bdi>
                            </td>
                            <td className="py-3.5 px-3 text-start">
                              <bdi
                                dir="ltr"
                                className="inline-block text-xs font-mono tabular-nums text-content-secondary"
                              >
                                {sub.completed_orders_count}
                              </bdi>
                            </td>
                            <td className="py-3.5 ps-3 pe-5 text-end">
                              <bdi
                                dir="ltr"
                                className="inline-block text-sm font-medium font-mono tabular-nums text-content-primary"
                              >
                                ${sub.total_spent_usd} USD
                              </bdi>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {subscribersMeta.last_page > 1 && (
                <div className="p-4 border-t border-border-subtle flex items-center justify-between">
                  <span className="text-xs text-content-secondary font-mono tabular-nums">
                    {isAr
                      ? `صفحة ${subscribersMeta.current_page} من ${subscribersMeta.last_page}`
                      : `Page ${subscribersMeta.current_page} of ${subscribersMeta.last_page}`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={subscribersPage <= 1}
                      onClick={() => setSubscribersPage((p) => Math.max(1, p - 1))}
                      className="min-h-11 px-3 rounded-xl bg-surface-secondary border border-border-subtle text-xs font-bold text-content-primary disabled:opacity-40 cursor-pointer flex items-center gap-1"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      <span>{isAr ? 'السابق' : 'Prev'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={subscribersPage >= subscribersMeta.last_page}
                      onClick={() =>
                        setSubscribersPage((p) => Math.min(subscribersMeta.last_page, p + 1))
                      }
                      className="min-h-11 px-3 rounded-xl bg-surface-secondary border border-border-subtle text-xs font-bold text-content-primary disabled:opacity-40 cursor-pointer flex items-center gap-1"
                    >
                      <span>{isAr ? 'التالي' : 'Next'}</span>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminGuard>
  );
}
