// Shared error type for the API layer.
export class ApiError extends Error {
  constructor(message, { code = 'unknown', status = 0 } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export const NETWORK_MESSAGE =
  "Can't reach the ReRe AI server. Check that it is running.";

/** Normalise anything thrown by the API layer into { code, message }. */
export function toApiError(error) {
  if (error instanceof ApiError) return error;
  if (error && error.name === 'TypeError') {
    return new ApiError(NETWORK_MESSAGE, { code: 'network', status: 0 });
  }
  return new ApiError(
    (error && error.message) || 'Something went wrong. Please try again.',
    { code: 'unknown', status: 0 }
  );
}
