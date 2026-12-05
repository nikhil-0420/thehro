const rawBaseUrl = import.meta.env.PROD
  ? ''
  : (import.meta.env.VITE_API_URL ?? 'http://localhost:8000');

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
export const USE_MOCK = String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';

/**
 * Error thrown by the API client when a request fails or returns a non-2xx status.
 */
export class ApiError extends Error {
  constructor(message, status = 0, code = 'INTERNAL', details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Perform an HTTP request against the configured backend API.
 * Components should call domain functions in `src/api/` rather than `fetch` directly.
 */
export async function request(path, options = {}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const headers = new Headers(options.headers || {});
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isFormData && options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (err) {
    throw new ApiError(
      'Could not reach the server. Please check your internet connection and try again.',
      0,
      'NETWORK_ERROR',
      err
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '');

  if (!response.ok) {
    const errorObj = payload && typeof payload === 'object' ? payload.error : null;
    const code =
      (errorObj && typeof errorObj === 'object' && errorObj.code) ||
      mapStatusToCode(response.status);
    const message =
      (errorObj && typeof errorObj === 'object' && errorObj.message) ||
      (payload && typeof payload === 'object' && (payload.detail || payload.message)) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, code, payload);
  }

  return payload;
}

function mapStatusToCode(status) {
  switch (status) {
    case 400:
      return 'BAD_REQUEST';
    case 413:
      return 'FILE_TOO_LARGE';
    case 415:
      return 'UNSUPPORTED_TYPE';
    case 429:
      return 'RATE_LIMITED';
    default:
      return 'INTERNAL';
  }
}
