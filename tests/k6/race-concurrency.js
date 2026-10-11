import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_API_URL, DEFAULT_HEADERS } from './config.js';

export const options = {
  // Burst 20 concurrent users at the exact same moment
  scenarios: {
    order_burst: {
      executor: 'per-vu-iterations',
      vus: 20,
      iterations: 1,
      maxDuration: '15s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.1'], // Less than 10% errors
  },
};

const CANONICAL_SHIELD = "أوافق على الشروط والأحكام وسياسة الخصوصية، وأقر بأنني أقوم بشراء محتوى رقمي تعليمي، وأن تذكرة السحب المرفقة هي هدية ترويجية مجانية غير مستردة أو قابلة للتبديل";
const TARGET_COURSE_ID = "a2eb3275-5d5a-401a-aee1-94933214e5ca";

export default function () {
  const vuId = __VU;
  const uniqueKey = `idemp_${Date.now()}_vu${vuId}_${Math.floor(Math.random() * 100000)}`;
  const email = `race_user_vu${vuId}_${Date.now()}@knzin-race.test`;

  const headers = {
    ...DEFAULT_HEADERS,
    'X-Forwarded-For': `192.168.100.${vuId}`,
  };

  const payload = JSON.stringify({
    email: email,
    course_id: TARGET_COURSE_ID,
    item_type: 'bundle',
    legal_terms_agreed: true,
    legal_shield_text: CANONICAL_SHIELD,
    idempotency_key: uniqueKey,
    quiz_answers: {
      experience_level: 'beginner',
      learning_goal: 'career_readiness',
      weekly_hours: '5_to_10',
    },
  });

  const res = http.post(`${BASE_API_URL}/checkout/orders`, payload, { headers });

  check(res, {
    'order created successfully (201) or accepted (200)': (r) => r.status === 201 || r.status === 200,
    'no database deadlock (not 500)': (r) => r.status !== 500,
    'returns order reference number': (r) => {
      try {
        const body = JSON.parse(r.body);
        return !!(body.data?.order_number || body.data?.orderNumber || body.order_number);
      } catch (_) {
        return false;
      }
    },
  });

  sleep(0.5);
}
