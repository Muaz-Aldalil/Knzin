import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { BASE_API_URL, DEFAULT_HEADERS } from './config.js';

export const options = {
  vus: 1,
  duration: '10s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<300'],
  },
};

export default function () {
  group('01. Health & Infrastructure', () => {
    const res = http.get(`${BASE_API_URL}/health`, { headers: DEFAULT_HEADERS });
    check(res, {
      'health returns 200': (r) => r.status === 200,
      'health status is healthy': (r) => {
        try {
          return JSON.parse(r.body).status === 'healthy';
        } catch (_) {
          return false;
        }
      },
    });
  });

  sleep(0.5);

  group('02. Public CMS Content', () => {
    const siteWideRes = http.get(`${BASE_API_URL}/content/site-wide`, { headers: DEFAULT_HEADERS });
    check(siteWideRes, {
      'site-wide content returns 200': (r) => r.status === 200,
    });

    const landingRes = http.get(`${BASE_API_URL}/content/landing`, { headers: DEFAULT_HEADERS });
    check(landingRes, {
      'landing content returns 200': (r) => r.status === 200,
    });
  });

  sleep(0.5);

  group('03. Course Catalog & Details', () => {
    const coursesRes = http.get(`${BASE_API_URL}/catalog/courses`, { headers: DEFAULT_HEADERS });
    const ok = check(coursesRes, {
      'courses list returns 200': (r) => r.status === 200,
      'courses response has data': (r) => {
        try {
          const body = JSON.parse(r.body);
          return (body.data && body.data.length >= 0) || Array.isArray(body);
        } catch (_) {
          return false;
        }
      },
    });

    if (ok) {
      try {
        const body = JSON.parse(coursesRes.body);
        const list = body.data || body;
        if (Array.isArray(list) && list.length > 0 && list[0].slug) {
          const slug = list[0].slug;
          const detailRes = http.get(`${BASE_API_URL}/catalog/courses/${slug}`, { headers: DEFAULT_HEADERS });
          check(detailRes, {
            'course detail returns 200': (r) => r.status === 200,
          });
        }
      } catch (_) {}
    }
  });

  sleep(0.5);

  group('04. Promotional Draws & Live Activity', () => {
    const drawsRes = http.get(`${BASE_API_URL}/draws/active`, { headers: DEFAULT_HEADERS });
    check(drawsRes, {
      'active draws returns 200': (r) => r.status === 200,
    });

    const activityRes = http.get(`${BASE_API_URL}/activity/recent`, { headers: DEFAULT_HEADERS });
    check(activityRes, {
      'recent activity returns 200': (r) => r.status === 200,
    });
  });

  sleep(0.5);

  group('05. Guest Authentication', () => {
    const uniqueEmail = `guest_perf_${Date.now()}_${Math.floor(Math.random() * 100000)}@knzin-perf.test`;
    const payload = JSON.stringify({
      email: uniqueEmail,
    });
    const authRes = http.post(`${BASE_API_URL}/auth/guest`, payload, { headers: DEFAULT_HEADERS });
    check(authRes, {
      'guest auth returns 200 or 201': (r) => r.status === 200 || r.status === 201,
      'auth token generated': (r) => {
        try {
          const body = JSON.parse(r.body);
          return !!(body.data?.token || body.token);
        } catch (_) {
          return false;
        }
      },
    });
  });

  sleep(1);
}
