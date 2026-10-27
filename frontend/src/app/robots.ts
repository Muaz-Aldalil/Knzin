import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/seo';

const PUBLIC_ALLOW_PATHS = [
  '/',
  '/ar',
  '/en',
  '/ar/courses/',
  '/en/courses/',
  '/ar/raffle',
  '/en/raffle',
  '/ar/draws',
  '/en/draws',
  '/ar/affiliate',
  '/en/affiliate',
  '/ar/search',
  '/en/search',
  '/llms.txt',
  '/llms-full.txt',
];

const PRIVATE_DISALLOW_PATHS = [
  '/api/',
  '/ar/admin/',
  '/en/admin/',
  '/ar/account/',
  '/en/account/',
  '/ar/dashboard',
  '/en/dashboard',
  '/ar/orders/',
  '/en/orders/',
  '/ar/order-summary/',
  '/en/order-summary/',
  '/ar/payments/',
  '/en/payments/',
  '/ar/tickets',
  '/en/tickets',
  '/ar/profile',
  '/en/profile',
  '/ar/notifications',
  '/en/notifications',
  '/ar/course-player/',
  '/en/course-player/',
  '/ar/lessons/',
  '/en/lessons/',
  '/ar/auth/',
  '/en/auth/',
  '/*/*/learn',
];

const AI_GEO_USER_AGENTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'ClaudeBot',
  'Claude-Web',
  'anthropic-ai',
  'Google-Extended',
  'Applebot-Extended',
  'cohere-ai',
];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: PUBLIC_ALLOW_PATHS,
        disallow: PRIVATE_DISALLOW_PATHS,
      },
      {
        userAgent: AI_GEO_USER_AGENTS,
        allow: PUBLIC_ALLOW_PATHS,
        disallow: PRIVATE_DISALLOW_PATHS,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
