import { post } from './client.js';
import { ApiError } from './errors.js';
import { writeSession, clearSession } from '../lib/session.js';

/**
 * Accounts: register and sign in.
 *
 * Backend contract (documented in README.md):
 *   POST /api/auth/register  {name, email, password} -> {token|access_token, user?}
 *   POST /api/auth/login     {email, password}       -> {token|access_token, user?}
 *   Errors use the usual {"error": {"code", "message"}} shape.
 *
 * This is the only module that knows those paths — swapping in a different
 * auth scheme means changing this file alone.
 */

const NOT_AVAILABLE_MESSAGE =
  'Accounts are not available on this server yet. The ReRe AI server needs its sign-up and sign-in endpoints.';

function sessionFrom(data, fallback) {
  const token = data?.token || data?.access_token || data?.jwt;
  if (!token) {
    throw new ApiError('The server did not confirm the sign-in. Please try again.', {
      code: 'bad_response',
      status: 502,
    });
  }
  const user = data?.user || {};
  return {
    token,
    user: {
      id: user.id || user.user_id || null,
      name: user.name || fallback.name || '',
      email: user.email || fallback.email || '',
    },
  };
}

async function send(path, body, fallbackUser) {
  let data;
  try {
    data = await post(path, { body });
  } catch (error) {
    if (error && error.status === 404) {
      throw new ApiError(NOT_AVAILABLE_MESSAGE, { code: 'not_found', status: 404 });
    }
    throw error;
  }
  const session = sessionFrom(data, fallbackUser);
  writeSession(session);
  return session;
}

/** POST /api/auth/register */
export function register({ name, email, password }) {
  return send('/auth/register', { name, email, password }, { name, email });
}

/** POST /api/auth/login */
export function login({ email, password }) {
  return send('/auth/login', { email, password }, { email });
}

export function logout() {
  clearSession();
}
