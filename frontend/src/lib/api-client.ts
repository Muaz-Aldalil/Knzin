/**
 * KNZiN API Client
 * Standardized client handling JSend envelopes (success, fail, error),
 * Sanctum Bearer tokens, and base configuration.
 */

export interface JSendSuccess<T = any> {
  status: 'success';
  data: T;
}

export interface JSendFail {
  status: 'fail';
  code: string;
  message: string;
  errors?: Record<string, string[]>;
}

export interface JSendError {
  status: 'error';
  code?: string;
  message: string;
}

export type JSendResponse<T = any> = JSendSuccess<T> | JSendFail | JSendError;

export class ApiError extends Error {
  public code: string;
  public httpStatus: number;
  public errors?: Record<string, string[]>;
  public data?: any;

  constructor(message: string, code = 'ERR_UNKNOWN', httpStatus = 400, errors?: Record<string, string[]>, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.errors = errors;
    this.data = data;
  }
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === 'production' ? '/api/v1' : 'http://localhost:8000/api/v1');

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

export async function apiClient<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('knzin_auth_token') : null;

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers: Record<string, string> = {
    'Accept': 'application/json',
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (typeof window !== 'undefined') {
    const pathname = window.location?.pathname || '';
    const pathLocale = pathname.startsWith('/en')
      ? 'en'
      : pathname.startsWith('/ar')
        ? 'ar'
        : '';
    const htmlLang = typeof document !== 'undefined' ? document.documentElement.lang : '';
    const resolvedLocale = pathLocale || (htmlLang.startsWith('en') ? 'en' : 'ar');

    if (!headers['X-Locale']) {
      headers['X-Locale'] = resolvedLocale;
    }
    if (!headers['Accept-Language']) {
      headers['Accept-Language'] = resolvedLocale;
    }

    try {
      const refBackup = localStorage.getItem('knzin_ref_backup');
      if (refBackup && !headers['X-Referral-Code']) {
        headers['X-Referral-Code'] = refBackup;
      }
    } catch {
      // Ignore storage access errors
    }
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
  });

  // Automatically evict stale tokens on 401 Unauthorized (PROD-007 & F4)
  if (response.status === 401 && typeof window !== 'undefined') {
    localStorage.removeItem('knzin_auth_token');
    localStorage.removeItem('knzin_user');
    window.dispatchEvent(new Event('storage'));
  }

  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');

  if (!isJson) {
    if (!response.ok) {
      throw new ApiError(`HTTP Error ${response.status}`, 'ERR_HTTP', response.status);
    }
    return {} as T;
  }

  const data: JSendResponse<T> = await response.json();

  if (data.status === 'fail') {
    const rawError = (data as any).error;
    const msg =
      (data as any).message ||
      (typeof rawError === 'string' ? rawError : rawError?.message) ||
      'Request failed';
    const code =
      (data as any).code ||
      (typeof rawError === 'object' ? rawError?.code : undefined) ||
      'ERR_FAIL';

    throw new ApiError(
      msg,
      code,
      response.status,
      data.errors,
      (data as any).pricing || (data as any).data
    );
  }

  if (data.status === 'error') {
    throw new ApiError(data.message, data.code || 'ERR_INTERNAL_SERVER', response.status);
  }

  if (!response.ok) {
    throw new ApiError(
      (data as any)?.message || `HTTP Error ${response.status}`,
      (data as any)?.code || 'ERR_HTTP',
      response.status
    );
  }

  return data.data;
}
