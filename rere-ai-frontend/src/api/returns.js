import { get, post, del } from './client.js';

/** GET /api/returns — paginated list with filters. */
export function listReturns(params = {}) {
  return get('/returns', {
    query: {
      page: params.page,
      page_size: params.page_size,
      product_id: params.product_id,
      category: params.category,
      date_from: params.date_from,
      date_to: params.date_to,
      search: params.search,
    },
  });
}

/** POST /api/returns — record a single return. */
export function createReturn(payload) {
  return post('/returns', { body: payload });
}

/** DELETE /api/returns/{id} */
export function deleteReturn(id) {
  return del(`/returns/${encodeURIComponent(id)}`);
}
