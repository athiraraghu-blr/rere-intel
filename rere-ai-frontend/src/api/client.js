import { ApiError, NETWORK_MESSAGE } from './errors.js';

/**
 * The single place where the app talks to the backend.
 * Every other module (returns, uploads, analytics, insights, reports)
 * goes through the helpers here, so the base URL is the only thing that
 * changes when the frontend is served by the backend later.
 */
const DEFAULT_BASE_URL = 'http://localhost:8000/api';

export const baseUrl = String(import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL).replace(
  /\/+$/,
  ''
);

export const mockMode = String(import.meta.env.VITE_USE_MOCKS || '').toLowerCase() === 'true';

export const SERVER_STATUS_EVENT = 'rere:server-status';

function emitServerStatus(reachable) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(SERVER_STATUS_EVENT, { detail: { reachable } })
  );
}

/** Subscribe to server reachability changes. Returns an unsubscribe function. */
export function onServerStatus(listener) {
  const handler = (event) => listener(event.detail.reachable);
  window.addEventListener(SERVER_STATUS_EVENT, handler);
  return () => window.removeEventListener(SERVER_STATUS_EVENT, handler);
}

/** Absolute URL for a path inside the API (used for downloads/links). */
export function apiUrl(path) {
  return `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

function withQuery(path, query) {
  const params = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    params.append(key, String(value));
  });
  const qs = params.toString();
  return qs ? `${path}${path.includes('?') ? '&' : '?'}${qs}` : path;
}

async function readErrorBody(response) {
  try {
    const body = await response.json();
    if (body && body.error && body.error.message) {
      return new ApiError(body.error.message, {
        code: body.error.code || 'error',
        status: response.status,
      });
    }
  } catch {
    /* body was not JSON */
  }
  if (response.status >= 500) {
    return new ApiError('The server had a problem. Please try again in a moment.', {
      code: 'server_error',
      status: response.status,
    });
  }
  return new ApiError('That request could not be completed. Please try again.', {
    code: 'request_failed',
    status: response.status,
  });
}

/**
 * Perform an API request.
 * @param {string} path  path under the base URL, e.g. "/returns"
 * @param {object} options
 * @param {'GET'|'POST'|'DELETE'|'PATCH'} options.method
 * @param {object} [options.query]   query string params (null/undefined skipped)
 * @param {any}    [options.body]    JSON body (ignored when formData is given)
 * @param {FormData} [options.formData] multipart body
 * @param {boolean} [options.raw]    resolve with the raw Response (for files)
 */
export async function request(path, options = {}) {
  const { method = 'GET', query, body, formData, signal, raw = false } = options;
  const fullPath = withQuery(path, query);

  if (mockMode) {
    const { handleMock } = await import('../lib/mockData.js');
    return handleMock(method, fullPath, { body, raw });
  }

  let response;
  try {
    const headers = {};
    let payload;
    if (formData) {
      payload = formData;
    } else if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    response = await fetch(apiUrl(fullPath), {
      method,
      headers,
      body: payload,
      signal,
    });
  } catch (error) {
    emitServerStatus(false);
    if (error && error.name === 'AbortError') throw error;
    throw new ApiError(NETWORK_MESSAGE, { code: 'network', status: 0 });
  }

  emitServerStatus(true);

  if (raw) return response;
  if (response.status === 204) return null;

  if (!response.ok) throw await readErrorBody(response);

  if (response.headers.get('content-type')?.includes('application/json')) {
    return response.json();
  }
  return response.text();
}

export const get = (path, options = {}) => request(path, { ...options, method: 'GET' });
export const post = (path, options = {}) => request(path, { ...options, method: 'POST' });
export const del = (path, options = {}) => request(path, { ...options, method: 'DELETE' });

/** Download a file (PDF) as a Blob. */
export async function getBlob(path, options = {}) {
  const fullPath = withQuery(path, options.query);

  if (mockMode) {
    const { handleMock } = await import('../lib/mockData.js');
    return handleMock('GET', fullPath);
  }

  let response;
  try {
    response = await fetch(apiUrl(fullPath));
  } catch {
    emitServerStatus(false);
    throw new ApiError(NETWORK_MESSAGE, { code: 'network', status: 0 });
  }
  emitServerStatus(true);
  if (!response.ok) throw await readErrorBody(response);
  return response.blob();
}

/** Quick health check used by the "server unreachable" banner. */
export function checkHealth() {
  return get('/health');
}
