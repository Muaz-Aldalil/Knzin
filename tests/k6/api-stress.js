import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_API_URL, DEFAULT_HEADERS } from './config.js';

export const options = {
  stages: [
    { duration: '5s', target: 20 },   // Warmup to 20 VUs
    { duration: '10s', target: 50 },  // Surge to 50 VUs
    { duration: '15s', target: 100 }, // Peak Stress at 100 VUs
    { duration: '5s', target: 0 },    // Cooldown
  ],
  thresholds: {
    // Under extreme stress, we want 95% of valid responses under 2s
    'http_req_duration{expected_response:true}': ['p(95)<2000'],
  },
};

export default function () {
  const vuId = __VU;
  const headers = {
    ...DEFAULT_HEADERS,
    'X-Forwarded-For': `172.20.${Math.floor(vuId / 250)}.${vuId % 250 + 1}`,
  };

  // 1. Stress the unthrottled health check
  const healthRes = http.get(`${BASE_API_URL}/health`, { headers });
  check(healthRes, {
    'health check status is 200': (r) => r.status === 200,
  });

  sleep(0.2);

  // 2. Stress the public catalog & CMS
  const catalogRes = http.get(`${BASE_API_URL}/catalog/courses`, { headers });
  check(catalogRes, {
    'catalog responds (200 or 429)': (r) => r.status === 200 || r.status === 429,
  });

  sleep(0.3);

  // 3. Stress active draws
  const drawsRes = http.get(`${BASE_API_URL}/draws/active`, { headers });
  check(drawsRes, {
    'draws responds (200 or 429)': (r) => r.status === 200 || r.status === 429,
  });

  sleep(0.5);
}
