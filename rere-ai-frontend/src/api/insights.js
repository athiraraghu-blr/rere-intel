import { get, post } from './client.js';

/** GET /api/insights */
export function getInsights() {
  return get('/insights');
}

/** POST /api/insights/refresh */
export function refreshInsights() {
  return post('/insights/refresh');
}
