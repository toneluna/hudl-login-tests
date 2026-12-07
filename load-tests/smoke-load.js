// k6 load test: a small, polite baseline against Grafana's QuickPizza demo app,
// a public site built for k6 practice. It never targets hudl.com: load testing
// a production site you don't own is not acceptable.
//
// Run: k6 run load-tests/smoke-load.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';

export const options = {
  // Ramp up to 5 virtual users, hold, then ramp down (about 40 seconds total).
  stages: [
    { duration: '10s', target: 5 },
    { duration: '20s', target: 5 },
    { duration: '10s', target: 0 },
  ],
  // The run fails if these service-level targets are missed.
  thresholds: {
    http_req_failed: ['rate<0.01'], // under 1% of requests fail
    http_req_duration: ['p(95)<1000'], // 95% of requests finish under 1 second
    checks: ['rate>0.99'],
  },
};

export default function () {
  const res = http.get(`${BASE_URL}/`);
  check(res, {
    'status is 200': (r) => r.status === 200,
    'page has the app name': (r) => r.body.includes('QuickPizza'),
  });
  sleep(1); // think time between requests, like a real user
}
