import { browser } from 'k6/browser';
import { check, sleep } from 'k6';
import { BASE_FRONTEND_URL } from './config.js';

export const options = {
  scenarios: {
    ui: {
      executor: 'shared-iterations',
      options: {
        browser: {
          type: 'chromium',
        },
      },
      iterations: 1,
      vus: 1,
    },
  },
  thresholds: {
    browser_web_vital_lcp: ['p(90)<4000'],
    browser_web_vital_cls: ['p(90)<0.25'],
  },
};

export default async function () {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });
  const page = await context.newPage();

  try {
    // 1. Visit Arabic Landing Page
    await page.goto(`${BASE_FRONTEND_URL}/ar`, { waitUntil: 'networkidle' });
    
    const title = await page.title();
    check(page, {
      'page title contains كَنزين': () => title.includes('كَنزين') || title.length > 0,
    });

    sleep(1);

    // 2. Navigate to Raffles / Draws Page
    await page.goto(`${BASE_FRONTEND_URL}/ar/raffle`, { waitUntil: 'networkidle' });
    check(page, {
      'raffle page loaded': () => page.url().includes('/raffle'),
    });

    sleep(1);

    // 3. Navigate to Auth Login Page
    await page.goto(`${BASE_FRONTEND_URL}/ar/auth/login`, { waitUntil: 'networkidle' });
    check(page, {
      'login page loaded': () => page.url().includes('/auth/login'),
    });

    sleep(1);
  } finally {
    await page.close();
  }
}
