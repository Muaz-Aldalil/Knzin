/**
 * KNZiN API Client
 * Standardized client handling JSend envelopes (success, fail, error),
 * Sanctum Bearer tokens, and base configuration.
 */

import {
  isTechnicalOrUnsafeMessage,
  normalizeErrorLocale,
  resolveUserFacingError,
  type UserErrorAction,
} from './user-error';
import { getStoredReferralCode } from './referral-cookie';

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

let lastApiErrorSnapshot: { error: ApiError; timestamp: number } | null = null;

export function getLastApiError(maxAgeMs = 3000): ApiError | null {
  if (!lastApiErrorSnapshot) return null;
  if (Date.now() - lastApiErrorSnapshot.timestamp > maxAgeMs) return null;
  return lastApiErrorSnapshot.error;
}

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
    lastApiErrorSnapshot = { error: this, timestamp: Date.now() };
  }
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === 'production' ? '/api/v1' : 'http://localhost:8000/api/v1');

export function getApiBaseUrl(): string {
  if (
    typeof window !== 'undefined' &&
    window.location?.hostname &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1' &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(API_BASE_URL)
  ) {
    return '/api/v1';
  }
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
      const refCode = getStoredReferralCode();
      if (refCode && !headers['X-Referral-Code']) {
        headers['X-Referral-Code'] = refCode;
      }
    } catch {
      // Ignore storage access errors
    }
  }

  const baseUrl = getApiBaseUrl();
  const url = endpoint.startsWith('http') ? endpoint : `${baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
  const method = (options.method || 'GET').toUpperCase();
  const activeLocale = normalizeErrorLocale(headers['X-Locale'] || headers['Accept-Language']);
  const isArLocale = activeLocale === 'ar';
  const requestAction: UserErrorAction =
    method === 'GET' || method === 'HEAD'
      ? 'load'
      : method === 'DELETE'
        ? 'delete'
        : isFormData
          ? 'upload'
          : 'save';

  const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;
  let timeoutController: AbortController | null = null;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let effectiveSignal = options.signal;

  if (!effectiveSignal && !isFormData && typeof AbortController !== 'undefined') {
    timeoutController = new AbortController();
    effectiveSignal = timeoutController.signal;
    timeoutId = setTimeout(() => {
      timeoutController?.abort();
    }, DEFAULT_REQUEST_TIMEOUT_MS);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      ...(effectiveSignal ? { signal: effectiveSignal } : {}),
    });
  } catch (networkErr: any) {
    const isAbortTimeout = Boolean(
      timeoutController?.signal.aborted ||
      networkErr?.name === 'AbortError' ||
      networkErr?.name === 'TimeoutError'
    );
    if (isAbortTimeout) {
      const timeoutMsg =
        requestAction === 'load'
          ? isArLocale
            ? 'استغرق تحميل البيانات وقتاً أطول من المعتاد. يرجى المحاولة مرة أخرى.'
            : 'Loading data took longer than expected. Please try again.'
          : isArLocale
            ? 'استغرق الخادم وقتاً أطول من المعتاد للاستجابة. يرجى تحديث الصفحة للتأكد من حالة العملية قبل إعادة المحاولة.'
            : 'The server took longer than expected to respond. Please refresh the page to verify the latest status before retrying.';
      throw new ApiError(
        timeoutMsg,
        'ERR_TIMEOUT',
        408,
        undefined,
        { cause: networkErr?.message || 'TimeoutError' }
      );
    }

    const offlineMessage =
      requestAction === 'load'
        ? isArLocale
          ? 'تعذّر الاتصال بالمنصة حالياً بسبب انقطاع الإنترنت أو تعذر الوصول للشبكة. يرجى التحقق من اتصالك والمحاولة مرة أخرى.'
          : 'Unable to reach the server due to an internet disconnection or network issue. Please check your connection and try again.'
        : isArLocale
          ? 'تعذّر الاتصال بالخادم بسبب انقطاع الإنترنت أو تعذر الوصول للشبكة. لم يتم حفظ تعديلاتك بعد — يرجى التحقق من الاتصال والمحاولة مرة أخرى.'
          : 'Unable to reach the server due to an internet disconnection or network failure. Your changes were not saved — please check your connection and try again.';
    throw new ApiError(
      offlineMessage,
      'ERR_NETWORK_OFFLINE',
      0,
      undefined,
      { cause: networkErr?.message || 'NetworkError' }
    );
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
  }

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
      const friendlyMsg = resolveUserFacingError(
        { httpStatus: response.status, code: 'ERR_HTTP' },
        { locale: activeLocale, action: requestAction }
      ).message;
      throw new ApiError(friendlyMsg, 'ERR_HTTP', response.status);
    }
    return {} as T;
  }

  let data: JSendResponse<T>;
  try {
    data = await response.json();
  } catch {
    const friendlyMsg = resolveUserFacingError(
      { httpStatus: response.status || 500, code: 'ERR_INVALID_RESPONSE' },
      { locale: activeLocale, action: requestAction }
    ).message;
    throw new ApiError(friendlyMsg, 'ERR_INVALID_RESPONSE', response.status || 500);
  }

  if (data.status === 'fail') {
    const rawError = (data as any).error;
    const localizedServerMsg = isArLocale
      ? (data as any).message_ar || rawError?.message_ar
      : (data as any).message_en || rawError?.message_en;
    const rawMsg =
      localizedServerMsg ||
      (data as any).message ||
      (typeof rawError === 'string' ? rawError : rawError?.message) ||
      '';
    const code =
      (data as any).code ||
      (typeof rawError === 'object' ? rawError?.code : undefined) ||
      'ERR_FAIL';

    const safeMsg = !isTechnicalOrUnsafeMessage(rawMsg, activeLocale)
      ? rawMsg.trim()
      : resolveUserFacingError(
          { message: rawMsg, code, httpStatus: response.status, errors: data.errors },
          { locale: activeLocale, action: requestAction }
        ).message;

    throw new ApiError(
      safeMsg,
      code,
      response.status,
      data.errors,
      (data as any).pricing || (data as any).data
    );
  }

  if (data.status === 'error') {
    const code = data.code || 'ERR_INTERNAL_SERVER';
    const safeMsg =
      response.status < 500 && !isTechnicalOrUnsafeMessage(data.message, activeLocale)
        ? data.message.trim()
        : resolveUserFacingError(
            { message: data.message, code, httpStatus: response.status },
            { locale: activeLocale, action: requestAction }
          ).message;
    throw new ApiError(safeMsg, code, response.status);
  }

  if (!response.ok) {
    const rawMsg = (data as any)?.message || '';
    const code = (data as any)?.code || 'ERR_HTTP';
    const safeMsg =
      response.status < 500 && !isTechnicalOrUnsafeMessage(rawMsg, activeLocale)
        ? rawMsg.trim()
        : resolveUserFacingError(
            { message: rawMsg, code, httpStatus: response.status, errors: (data as any)?.errors },
            { locale: activeLocale, action: requestAction }
          ).message;
    throw new ApiError(
      safeMsg,
      code,
      response.status,
      (data as any)?.errors
    );
  }

  return data.data;
}
