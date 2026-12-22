import { get } from './client.js';

/** GET /api/analytics/summary */
export function getSummary() {
  return get('/analytics/summary');
}

/** GET /api/analytics/products */
export function getProducts() {
  return get('/analytics/products');
}

/** GET /api/analytics/trends?split_by_category=true|false */
export function getTrends(splitByCategory = false) {
  return get('/analytics/trends', { query: { split_by_category: splitByCategory } });
}
