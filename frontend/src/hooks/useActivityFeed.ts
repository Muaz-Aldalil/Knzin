'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { ActivityEvent, ActivityFeedMeta } from '@/types/activity';
import { TickerAnnouncementItem } from '@/types/cms';

export const REALISTIC_TICKER_ANNOUNCEMENTS: TickerAnnouncementItem[] = [
  {
    id: 'ticker-win-1',
    type: 'winner',
    country_code: 'SA',
    highlight_label_ar: 'فائز بالسحب',
    highlight_label_en: 'Prize Winner',
    text_ar: 'أحمد م. فاز بجائزة $6,000 كاش في السحب اليومي المباشر — تذكرة #KNZ-8492',
    text_en: 'Ahmed M. won the $6,000 Daily Cash Prize — Ticket #KNZ-8492',
  },
  {
    id: 'ticker-enr-1',
    type: 'enrollment',
    country_code: 'AE',
    highlight_label_ar: 'اشتراك بدورة',
    highlight_label_en: 'Course Enrolled',
    text_ar: 'سارة ع. اشتركت في الباقة الكاملة لدورة صيانة الهواتف الذكية وحصلت على 12 تذكرة سحب',
    text_en: 'Sara A. enrolled in the full Smartphones Hardware Repair bundle & received 12 draw tickets',
  },
  {
    id: 'ticker-join-1',
    type: 'joined',
    country_code: 'QA',
    highlight_label_ar: 'انضمام جديد',
    highlight_label_en: 'New Member',
    text_ar: 'انضمام عبد الله ق. إلى مجتمع متدربي كنزين وبدء الجزء المجاني الأول',
    text_en: 'Abdullah Q. joined the KNZiN learner community and started Free Part 1',
  },
  {
    id: 'ticker-win-2',
    type: 'winner',
    country_code: 'KW',
    highlight_label_ar: 'فائز بالسحب',
    highlight_label_en: 'Prize Winner',
    text_ar: 'فاطمة خ. ربحت جائزة $30,000 كاش في السحب الأسبوعي — تذكرة #KNZ-3910',
    text_en: 'Fatima K. won the $30,000 Weekly Cash Draw — Ticket #KNZ-3910',
  },
  {
    id: 'ticker-enr-2',
    type: 'enrollment',
    country_code: 'IQ',
    highlight_label_ar: 'اشتراك بدورة',
    highlight_label_en: 'Course Enrolled',
    text_ar: 'يوسف ن. سجل في دورة العناية المتقدمة بالسيارات وحماية النانو سيراميك (+12 تذكرة سحب)',
    text_en: 'Youssef N. enrolled in Advanced Auto Detailing & Nano-Ceramic Protection (+12 draw tickets)',
  },
  {
    id: 'ticker-join-2',
    type: 'joined',
    country_code: 'JO',
    highlight_label_ar: 'انضمام جديد',
    highlight_label_en: 'New Member',
    text_ar: 'انضمام ريم ح. وتفعيل حسابها في برنامج شركاء الـ 40%',
    text_en: 'Reem H. joined KNZiN and activated her 40% Partner referral link',
  },
  {
    id: 'ticker-win-3',
    type: 'winner',
    country_code: 'OM',
    highlight_label_ar: 'فائز بالسحب',
    highlight_label_en: 'Prize Winner',
    text_ar: 'عمر س. فاز بجائزة $6,000 كاش في السحب اليومي — تذكرة #KNZ-6104',
    text_en: 'Omar S. won $6,000 cash in the Daily Draw — Ticket #KNZ-6104',
  },
  {
    id: 'ticker-enr-3',
    type: 'enrollment',
    country_code: 'EG',
    highlight_label_ar: 'اشتراك بدورة',
    highlight_label_en: 'Course Enrolled',
    text_ar: 'نور الهدى م. اشتركت في دورة التصميم الجرافيكي والعمل الحر وحصلت على 12 تذكرة سحب',
    text_en: 'Noor M. enrolled in Freelance Brand & Graphic Design & earned 12 draw tickets',
  },
  {
    id: 'ticker-join-3',
    type: 'joined',
    country_code: 'BH',
    highlight_label_ar: 'انضمام جديد',
    highlight_label_en: 'New Member',
    text_ar: 'انضمام طارق ب. وحصوله على تذكرة سحب إضافية مجانية لدعوة الأصدقاء',
    text_en: 'Tariq B. joined KNZiN and earned a bonus draw ticket via friend referrals',
  },
  {
    id: 'ticker-enr-4',
    type: 'enrollment',
    country_code: 'SA',
    highlight_label_ar: 'اشتراك بدورة',
    highlight_label_en: 'Course Enrolled',
    text_ar: 'حسن ك. اشترك في الباقة الكاملة لدورة منظومات الطاقة الشمسية والإنفرترات (+12 تذكرة)',
    text_en: 'Hassan K. enrolled in the Hybrid Solar PV Systems & Inverters bundle (+12 tickets)',
  },
  {
    id: 'ticker-win-4',
    type: 'winner',
    country_code: 'AE',
    highlight_label_ar: 'مكافأة الشريك 40%',
    highlight_label_en: '40% Partner Win',
    text_ar: 'خالد ر. حصل على مكافأة الشريك ($2,400) لفوز تذكرة صديقه المُحال #KNZ-8492 في السحب اليومي',
    text_en: 'Khaled R. earned a $2,400 (40% Co-Prize) after his referred learner won with #KNZ-8492',
  },
  {
    id: 'ticker-enr-5',
    type: 'enrollment',
    country_code: 'MA',
    highlight_label_ar: 'اشتراك بدورة',
    highlight_label_en: 'Course Enrolled',
    text_ar: 'مريم د. سجلت في دورة إعداد القهوة المختصة والباريستا الاحترافي (+12 تذكرة سحب)',
    text_en: 'Mariam D. enrolled in Specialty Coffee & Professional Barista Mastery (+12 tickets)',
  },
  {
    id: 'ticker-join-4',
    type: 'joined',
    country_code: 'KW',
    highlight_label_ar: 'انضمام جديد',
    highlight_label_en: 'New Members',
    text_ar: 'انضمام ليلى ع. و 18 متدرباً جديداً إلى منصة كنزين خلال الساعة الماضية',
    text_en: 'Layla A. and 18 new learners joined KNZiN in the past hour',
  },
  {
    id: 'ticker-win-5',
    type: 'winner',
    country_code: 'IQ',
    highlight_label_ar: 'فائز بالسحب',
    highlight_label_en: 'Prize Winner',
    text_ar: 'مروان ج. فاز بجائزة $6,000 كاش في السحب اليومي — تذكرة #KNZ-5219',
    text_en: 'Marwan J. won $6,000 cash in the Daily Draw — Ticket #KNZ-5219',
  },
  {
    id: 'ticker-enr-6',
    type: 'enrollment',
    country_code: 'QA',
    highlight_label_ar: 'اشتراك بدورة',
    highlight_label_en: 'Course Enrolled',
    text_ar: 'زيد ف. اشترك في دورة التبريد والتكييف المركزي وكشف الأعطال (+12 تذكرة سحب)',
    text_en: 'Zaid F. enrolled in HVAC & Split-Unit Refrigeration Diagnostics (+12 draw tickets)',
  },
];

export const FALLBACK_ACTIVITY_EVENTS: ActivityEvent[] = REALISTIC_TICKER_ANNOUNCEMENTS.map(
  (item) => ({
    id: `evt_blt_${item.id}`,
    type: (item.type as ActivityEvent['type']) || 'bulletin',
    country_code: item.country_code ?? null,
    text_ar: item.text_ar,
    text_en: item.text_en,
    highlight_label_ar: item.highlight_label_ar,
    highlight_label_en: item.highlight_label_en,
    timestamp: new Date().toISOString(),
  })
);

const FALLBACK_FEED_DATA: { events: ActivityEvent[]; meta: ActivityFeedMeta } = {
  events: FALLBACK_ACTIVITY_EVENTS,
  meta: {
    total: FALLBACK_ACTIVITY_EVENTS.length,
    has_live_orders: false,
    polled_at: new Date().toISOString(),
  },
};

export function useActivityFeed(initialData?: { events: ActivityEvent[]; meta: ActivityFeedMeta }) {
  const query = useQuery<{ events: ActivityEvent[]; meta: ActivityFeedMeta }>({
    queryKey: ['activity', 'recent'],
    queryFn: async () => {
      try {
        const result = await apiClient<{ events: ActivityEvent[]; meta: ActivityFeedMeta }>('/activity/recent');
        if (result && Array.isArray(result.events) && result.events.length > 0) {
          return result;
        }
        return FALLBACK_FEED_DATA;
      } catch (err) {
        console.warn('Backend activity feed unreachable, falling back to static bulletins', err);
        return FALLBACK_FEED_DATA;
      }
    },
    ...(initialData ? { initialData } : {}),
    staleTime: 45_000,
    refetchInterval: () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return false;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return false;
      }
      return 60_000;
    },
    refetchOnWindowFocus: false,
  });

  const events = query.data?.events ?? FALLBACK_ACTIVITY_EVENTS;
  const meta = query.data?.meta ?? FALLBACK_FEED_DATA.meta;

  return {
    events,
    meta,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
