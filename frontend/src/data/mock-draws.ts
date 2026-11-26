import { DrawItem, ConcludedDrawItem } from '@/types/draws';

/**
 * Helper to generate dynamic timestamps relative to current client runtime
 * ensuring offline fixtures always render realistic active countdowns.
 */
function getFutureDate(minutesFromNow: number): string {
  return new Date(Date.now() + minutesFromNow * 60 * 1000).toISOString();
}

function getPastDate(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60 * 1000).toISOString();
}

export function getMockServerTimeUtc(): string {
  return new Date().toISOString();
}

export const MOCK_ACTIVE_DRAWS: DrawItem[] = [
  {
    id: 'draw-monthly-grand',
    tier: 'monthly',
    execution_type: 'live_broadcast',
    title: 'السحب الشهري الكبير — $100,000 كاش',
    status: 'active',
    starts_at: getPastDate(60),
    ends_at: getFutureDate(30 * 24 * 60),
    badge_label: null,
    broadcast_url: 'https://youtube.com/live/knzin-grand-draw',
    total_eligible_tickets: 120000,
    track_config: {
      ribbon_shape: 'u_shaped',
      theme_color: 'gold',
      display_pool_size: 120000,
      pointer_target_serial: null,
    },
    prize: {
      title: '$100,000 جائزة نقدية كبرى لتمويل مشروعك الشخصي',
      description: 'جائزة نقدية كبرى بقيمة $100,000 USD تُسحب وتُسلّم للفائز عبر البث المباشر الرسمي لمنصة كنزين لتمويل مشروعك الشخصي.',
      category: 'cash',
      valuation_usd: 100000,
      image_url: '/images/prizes/cash-monthly.webp',
    },
  },
  {
    id: 'draw-weekly-active',
    tier: 'weekly',
    execution_type: 'live_broadcast',
    title: 'السحب الأسبوعي المباشر — $30,000 كاش',
    status: 'active',
    starts_at: getPastDate(60),
    ends_at: getFutureDate(7 * 24 * 60),
    badge_label: null,
    broadcast_url: 'https://youtube.com/live/knzin-weekly-draw',
    total_eligible_tickets: 18500,
    track_config: {
      ribbon_shape: 'u_shaped',
      theme_color: 'green',
      display_pool_size: 18500,
      pointer_target_serial: null,
    },
    prize: {
      title: '$30,000 جائزة نقدية أسبوعية مباشرة',
      description: 'جائزة نقدية أسبوعية بقيمة $30,000 USD تُسحب عبر البث المباشر الرسمي كل أسبوع لجميع حاملي تذاكر كنزين الفعالة.',
      category: 'cash',
      valuation_usd: 30000,
      image_url: '/images/prizes/cash-weekly.webp',
    },
  },
  {
    id: 'draw-daily-active',
    tier: 'daily',
    execution_type: 'automated_electronic',
    title: 'السحب اليومي النقدي — $6,000 كاش',
    status: 'active',
    starts_at: getPastDate(60),
    ends_at: getFutureDate(24 * 60),
    badge_label: 'سحب مضمون ومجدول رسمياً',
    broadcast_url: null,
    total_eligible_tickets: 6400,
    track_config: {
      ribbon_shape: 'straight',
      theme_color: 'blue',
      display_pool_size: 6400,
      pointer_target_serial: null,
    },
    prize: {
      title: '$6,000 جائزة نقدية يومية فورية',
      description: 'جائزة نقدية يومية بقيمة $6,000 USD تُسحب إلكترونياً بشكل مؤتمت وتُسلّم للفائز فور توثيق السحب.',
      category: 'cash',
      valuation_usd: 6000,
      image_url: '/images/prizes/cash-daily.webp',
    },
  },
  {
    id: 'draw-hourly-active',
    tier: 'hourly',
    execution_type: 'automated_electronic',
    title: 'السحب الساعي السريع — $100 كاش',
    status: 'active',
    starts_at: getPastDate(5),
    ends_at: getFutureDate(60),
    badge_label: 'سحب مضمون ومجدول رسمياً',
    broadcast_url: null,
    total_eligible_tickets: 420,
    track_config: {
      ribbon_shape: 'straight',
      theme_color: 'blue',
      display_pool_size: 500,
      pointer_target_serial: null,
    },
    prize: {
      title: '$100 جائزة نقدية ساعية فورية',
      description: 'جائزة نقدية فورية بقيمة $100 USD تُسحب إلكترونياً كل ساعة وتُسلّم للفائز فور توثيق السحب الساعي.',
      category: 'cash',
      valuation_usd: 100,
      image_url: '/images/prizes/cash-hourly.webp',
    },
  },
];

export const MOCK_CONCLUDED_DRAWS: ConcludedDrawItem[] = [
  {
    id: 'draw-monthly-prev-1',
    tier: 'monthly',
    title: 'السحب الشهري الكبير السابق ($100,000 كاش)',
    concluded_at: getPastDate(14 * 24 * 60),
    broadcast_replay_url: 'https://youtube.com/watch?v=knzin-m01-replay',
    prize: {
      title: '$100,000 كاش',
      valuation_usd: 100000,
      image_url: '/images/prizes/cash-monthly.webp',
    },
    winner: {
      winning_ticket_serial: '#KNZ-M01-0023',
      masked_name: 'سامر ل. خ.',
      first_name: 'سامر',
      avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
      country_code: 'SA',
      prize_delivered: true,
      selection_mode: 'targeted',
    },
  },
  {
    id: 'draw-weekly-prev-2',
    tier: 'weekly',
    title: 'السحب الأسبوعي السابق ($30,000 كاش)',
    concluded_at: getPastDate(7 * 24 * 60),
    broadcast_replay_url: 'https://youtube.com/watch?v=knzin-w01-replay',
    prize: {
      title: '$30,000 كاش',
      valuation_usd: 30000,
      image_url: '/images/prizes/cash-weekly.webp',
    },
    winner: {
      winning_ticket_serial: '#KNZ-W04-1049',
      masked_name: 'مروة ع. ج.',
      first_name: 'مروة',
      avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
      country_code: 'AE',
      prize_delivered: true,
      selection_mode: 'random_real',
    },
  },
  {
    id: 'draw-daily-prev-3',
    tier: 'daily',
    title: 'السحب اليومي النقدي السابق ($6,000 كاش)',
    concluded_at: getPastDate(26 * 60),
    broadcast_replay_url: null,
    prize: {
      title: '$6,000 كاش فوري',
      valuation_usd: 6000,
      image_url: '/images/prizes/cash-daily.webp',
    },
    winner: {
      winning_ticket_serial: '#KNZ-D12-8821',
      masked_name: 'حسين ك. م.',
      first_name: 'حسين',
      avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      country_code: 'EG',
      prize_delivered: true,
      selection_mode: 'random_real',
    },
  },
  {
    id: 'draw-daily-prev-4',
    tier: 'daily',
    title: 'السحب اليومي النقدي ($6,000 كاش)',
    concluded_at: getPastDate(2 * 24 * 60),
    broadcast_replay_url: null,
    prize: {
      title: '$6,000 كاش فوري',
      valuation_usd: 6000,
      image_url: '/images/prizes/cash-daily.webp',
    },
    winner: {
      winning_ticket_serial: '#KNZ-D11-4410',
      masked_name: 'خالد م. س.',
      country_code: 'JO',
      prize_delivered: true,
      selection_mode: 'random_real',
    },
  },
  {
    id: 'draw-daily-prev-5',
    tier: 'daily',
    title: 'السحب اليومي النقدي ($6,000 كاش)',
    concluded_at: getPastDate(3 * 24 * 60),
    broadcast_replay_url: null,
    prize: {
      title: '$6,000 كاش فوري',
      valuation_usd: 6000,
      image_url: '/images/prizes/cash-daily.webp',
    },
    winner: {
      winning_ticket_serial: '#KNZ-ADM-0105',
      masked_name: 'نور الهدى ع.',
      country_code: 'QA',
      prize_delivered: true,
      selection_mode: 'targeted',
    },
  },
  {
    id: 'draw-weekly-prev-6',
    tier: 'weekly',
    title: 'السحب الأسبوعي الكبير ($30,000 كاش)',
    concluded_at: getPastDate(14 * 24 * 60),
    broadcast_replay_url: null,
    prize: {
      title: '$30,000 كاش',
      valuation_usd: 30000,
      image_url: '/images/prizes/cash-weekly.webp',
    },
    winner: {
      winning_ticket_serial: '#KNZ-W03-7732',
      masked_name: 'طارق ز. ف.',
      country_code: 'KW',
      prize_delivered: true,
      selection_mode: 'random_real',
    },
  },
  {
    id: 'draw-daily-prev-7',
    tier: 'daily',
    title: 'السحب اليومي النقدي ($6,000 كاش)',
    concluded_at: getPastDate(4 * 24 * 60),
    broadcast_replay_url: null,
    prize: {
      title: '$6,000 كاش فوري',
      valuation_usd: 6000,
      image_url: '/images/prizes/cash-daily.webp',
    },
    winner: {
      winning_ticket_serial: '#KNZ-D10-3190',
      masked_name: 'ليلى ح. ر.',
      country_code: 'OM',
      prize_delivered: true,
      selection_mode: 'random_real',
    },
  },
  {
    id: 'draw-daily-prev-8',
    tier: 'daily',
    title: 'السحب اليومي النقدي ($6,000 كاش)',
    concluded_at: getPastDate(5 * 24 * 60),
    broadcast_replay_url: null,
    prize: {
      title: '$6,000 كاش فوري',
      valuation_usd: 6000,
      image_url: '/images/prizes/cash-daily.webp',
    },
    winner: {
      winning_ticket_serial: '#KNZ-ADM-0240',
      masked_name: 'ياسر ب. ن.',
      country_code: 'BH',
      prize_delivered: true,
      selection_mode: 'targeted',
    },
  },
  {
    id: 'draw-daily-prev-9',
    tier: 'daily',
    title: 'السحب اليومي النقدي ($6,000 كاش)',
    concluded_at: getPastDate(6 * 24 * 60),
    broadcast_replay_url: null,
    prize: {
      title: '$6,000 كاش فوري',
      valuation_usd: 6000,
      image_url: '/images/prizes/cash-daily.webp',
    },
    winner: {
      winning_ticket_serial: '#KNZ-D09-5501',
      masked_name: 'رنا ص. د.',
      country_code: 'MA',
      prize_delivered: true,
      selection_mode: 'random_real',
    },
  },
  {
    id: 'draw-daily-prev-10',
    tier: 'daily',
    title: 'السحب اليومي النقدي ($6,000 كاش)',
    concluded_at: getPastDate(8 * 24 * 60),
    broadcast_replay_url: null,
    prize: {
      title: '$6,000 كاش فوري',
      valuation_usd: 6000,
      image_url: '/images/prizes/cash-daily.webp',
    },
    winner: {
      winning_ticket_serial: '#KNZ-D08-1904',
      masked_name: 'عمر ق. ت.',
      country_code: 'DZ',
      prize_delivered: true,
      selection_mode: 'random_real',
    },
  },
];
