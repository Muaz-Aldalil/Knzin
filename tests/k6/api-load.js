import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_API_URL, DEFAULT_HEADERS, STANDARD_THRESHOLDS } from './config.js';

export const options = {
  stages: [
    { duration: '10s', target: 5 },  // Warm up
    { duration: '20s', target: 10 }, // Sustained realistic load
    { duration: '5s', target: 0 },   // Cool down
  ],
  thresholds: STANDARD_THRESHOLDS,
};

export default function () {
  const headers = {
    ...DEFAULT_HEADERS,
    'X-Forwarded-For': `198.51.100.${__VU}`,
  };

  // 1. Visit landing content
  const siteRes = http.get(`${BASE_API_URL}/content/site-wide`, { headers });
  check(siteRes, { 'site-wide status 200': (r) => r.status === 200 });

  sleep(1);

  // 2. Fetch active catalog courses
  const catalogRes = http.get(`${BASE_API_URL}/catalog/courses`, { headers });
  check(catalogRes, { 'catalog status 200': (r) => r.status === 200 });

  sleep(1.5);

  // 3. Check active promotional draws & ticker
  const drawsRes = http.get(`${BASE_API_URL}/draws/active`, { headers });
  check(drawsRes, { 'draws status 200': (r) => r.status === 200 });

  const activityRes = http.get(`${BASE_API_URL}/activity/recent`, { headers });
  check(activityRes, { 'activity status 200': (r) => r.status === 200 });

  sleep(2);
}
