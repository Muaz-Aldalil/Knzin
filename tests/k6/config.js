/**
 * KNZiN k6 Performance Testing Configuration
 */

export const BASE_API_URL = __ENV.API_URL || 'http://localhost:8000/api/v1';
export const BASE_FRONTEND_URL = __ENV.FRONTEND_URL || 'http://localhost:3000';

export const DEFAULT_HEADERS = {
  'Accept': 'application/json',
  'Content-Type': 'application/json',
};

// Common SLA Thresholds
export const STANDARD_THRESHOLDS = {
  http_req_failed: ['rate<0.01'], // <1% errors
  http_req_duration: ['p(95)<500', 'p(99)<1000'], // 95% of requests under 500ms
};
