'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { useLocale } from 'next-intl';
import { FeedbackDialog, FeedbackType } from './FeedbackDialog';
import { ApiError, getLastApiError } from '@/lib/api-client';
import {
  isChunkLoadError,
  isTechnicalOrUnsafeMessage,
  resolveUserFacingError,
} from '@/lib/user-error';

export type AdminErrorCauseCategory =
  | 'network'
  | 'permission'
  | 'session'
  | 'validation'
  | 'conflict'
  | 'server';

export interface ResolvedAdminError {
  title: string;
  message: string;
  causeCategory: AdminErrorCauseCategory;
}

/**
 * Diagnoses and formats any save/action error into a clear, human-readable
 * title and cause explanation (Internet Disconnection, Permission Withdrawn,
 * Session Expired, Validation Error, or Server/Conflict Error).
 */
export function resolveAdminSaveError(
  errorOrMessage: unknown,
  isAr: boolean,
  fallbackMessage?: string
): ResolvedAdminError {
  let apiErr: ApiError | null = null;
  let rawMessage = '';

  if (errorOrMessage instanceof ApiError) {
    apiErr = errorOrMessage;
    rawMessage = errorOrMessage.message || '';
  } else if (
    errorOrMessage &&
    typeof errorOrMessage === 'object' &&
    ('httpStatus' in errorOrMessage || 'code' in errorOrMessage || 'message' in errorOrMessage)
  ) {
    const obj = errorOrMessage as any;
    rawMessage = typeof obj.message === 'string' ? obj.message : '';
    if (typeof obj.httpStatus === 'number' || typeof obj.code === 'string') {
      apiErr = new ApiError(
        rawMessage || 'Error',
        obj.code || 'ERR_UNKNOWN',
        typeof obj.httpStatus === 'number' ? obj.httpStatus : 400,
        obj.errors,
        obj.data
      );
    }
  } else if (typeof errorOrMessage === 'string') {
    rawMessage = errorOrMessage;
    const recent = getLastApiError(3000);
    if (recent && (!rawMessage || recent.message === rawMessage)) {
      apiErr = recent;
    }
  }

  const trimmedMsg = (rawMessage || fallbackMessage || '').trim();
  const httpStatus = apiErr?.httpStatus;
  const code = (apiErr?.code || '').toUpperCase();
  const isBrowserOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false;

  const activeLocale = isAr ? 'ar' : 'en';

  if (isChunkLoadError(errorOrMessage)) {
    return {
      causeCategory: 'network',
      title: isAr
        ? 'تعذر الحفظ — يلزم تحديث الصفحة'
        : 'Unable to Save — Page Refresh Needed',
      message: isAr
        ? 'تم تحديث المنصة مؤخراً أو تعثّر تحميل أحد ملفات الصفحة. يرجى نسخ تعديلاتك المهمة ثم تحديث الصفحة والمحاولة مرة أخرى.'
        : 'The platform was recently updated or a page resource failed to load. Please refresh the page and try again.',
    };
  }

  // 1. Internet Disconnection / Network Unreachable
  const isNetworkPattern =
    httpStatus === 0 ||
    code === 'ERR_NETWORK_OFFLINE' ||
    code === 'ERR_NETWORK' ||
    isBrowserOffline ||
    /failed to fetch|networkerror|network request failed|load failed|err_internet_disconnected|انقطاع الإنترنت|تعذر الاتصال بالخادم/i.test(
      trimmedMsg
    );

  if (isNetworkPattern) {
    return {
      causeCategory: 'network',
      title: isAr
        ? 'تعذر الحفظ — انقطاع الاتصال بالإنترنت'
        : 'Unable to Save — Internet Disconnected',
      message: isAr
        ? 'تعذر حفظ التغييرات بسبب انقطاع الاتصال بالإنترنت أو تعذر الوصول إلى الخادم. تعديلاتك في هذه الصفحة لم تضيع — يرجى التحقق من اتصالك بالإنترنت ثم الضغط على "حفظ" مرة أخرى.'
        : 'Unable to save your changes because the internet connection was lost or the server could not be reached. Your edits on this page are still intact — please check your internet connection and click Save again.',
    };
  }

  // 2. Permission Withdrawn / Forbidden (403)
  const isPermissionWithdrawn =
    httpStatus === 403 ||
    code === 'ERR_FORBIDDEN' ||
    code === 'FORBIDDEN' ||
    code === 'INSUFFICIENT_CAPABILITY' ||
    code === 'ERR_SELF_SETTLEMENT_FORBIDDEN' ||
    /403|forbidden|unauthorized action|capability|permission|صلاحية|غير مصرح/i.test(
      trimmedMsg
    );

  if (isPermissionWithdrawn && httpStatus !== 401) {
    const basePermMsg = isAr
      ? 'تعذر حفظ التغييرات لأن حسابك لم يعد يمتلك الصلاحية الإدارية المطلوبة لتعديل هذا القسم (ربما تم سحب الصلاحية أو تعديل دورك الإداري).'
      : 'Unable to save your changes because your account no longer has the required administrative permission to edit this section (your permission may have been withdrawn or updated).';

    const hasSafeDetail =
      trimmedMsg &&
      !isTechnicalOrUnsafeMessage(trimmedMsg, activeLocale) &&
      trimmedMsg !== basePermMsg;

    return {
      causeCategory: 'permission',
      title: isAr
        ? 'تعذر الحفظ — تم سحب الصلاحية أو تقييد الوصول'
        : 'Unable to Save — Permission Withdrawn',
      message:
        code === 'ERR_SELF_SETTLEMENT_FORBIDDEN' && hasSafeDetail
          ? trimmedMsg
          : hasSafeDetail
            ? `${basePermMsg} (${trimmedMsg})`
            : basePermMsg,
    };
  }

  // 3. Session Expired / Unauthenticated (401)
  const isSessionExpired =
    httpStatus === 401 ||
    code === 'ERR_UNAUTHORIZED' ||
    code === 'ERR_ADMIN_SESSION_EXPIRED' ||
    code === 'UNAUTHENTICATED' ||
    /401|unauthenticated|token expired|session expired|انتهت الجلسة|انتهت جلسة/i.test(trimmedMsg);

  if (isSessionExpired) {
    return {
      causeCategory: 'session',
      title: isAr
        ? 'تعذر الحفظ — انتهت جلسة تسجيل الدخول'
        : 'Unable to Save — Session Expired',
      message: isAr
        ? 'تعذر حفظ التغييرات لأن جلسة تسجيل الدخول الخاصة بك قد انتهت. يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.'
        : 'Unable to save your changes because your login session has expired. Please sign in again and retry.',
    };
  }

  // 4. Validation / Field Input Error (422)
  let firstFieldError = '';
  if (apiErr?.errors && typeof apiErr.errors === 'object') {
    for (const fieldMessages of Object.values(apiErr.errors)) {
      if (Array.isArray(fieldMessages) && fieldMessages.length > 0 && fieldMessages[0]) {
        firstFieldError = fieldMessages[0];
        break;
      }
    }
  }

  const isValidation =
    httpStatus === 422 ||
    code === 'ERR_VALIDATION' ||
    code === 'VALIDATION_ERROR' ||
    code === 'ERR_PROTECTED_FIELD' ||
    Boolean(firstFieldError);

  if (isValidation) {
    const safeFieldMsg = !isTechnicalOrUnsafeMessage(firstFieldError, activeLocale)
      ? firstFieldError
      : '';
    const safeTrimmedMsg = !isTechnicalOrUnsafeMessage(trimmedMsg, activeLocale)
      ? trimmedMsg
      : '';
    const specificValidationMsg =
      safeFieldMsg ||
      safeTrimmedMsg ||
      (isAr
        ? 'يرجى مراجعة الحقول المدخلة والتأكد من صحتها قبل الحفظ.'
        : 'Please review the entered fields and ensure they are valid before saving.');
    return {
      causeCategory: 'validation',
      title: isAr
        ? 'تعذر الحفظ — بيانات غير مكتملة أو غير صالحة'
        : 'Unable to Save — Validation Error',
      message: specificValidationMsg,
    };
  }

  // 5. Conflict / State Lock Error (409)
  if (
    httpStatus === 409 ||
    code === 'ERR_CONFLICT' ||
    code === 'ERR_STATE_CONFLICT' ||
    code === 'ERR_LAST_ADMIN_LOCKOUT' ||
    code === 'ERR_COPRIZE_APPROVALS_INCOMPLETE'
  ) {
    const safeConflictMsg = !isTechnicalOrUnsafeMessage(trimmedMsg, activeLocale)
      ? trimmedMsg
      : resolveUserFacingError(apiErr || trimmedMsg, {
          locale: activeLocale,
          action: 'save',
          fallbackAr: 'تعذر حفظ التغييرات بسبب تعارض مع الحالة الحالية للسجل. يرجى تحديث الصفحة والمحاولة مرة أخرى.',
          fallbackEn: 'Unable to save changes due to a state conflict with the current record. Please refresh and try again.',
        }).message;

    return {
      causeCategory: 'conflict',
      title: isAr
        ? 'تعذر الحفظ — تعارض في حالة البيانات'
        : 'Unable to Save — State Conflict',
      message: safeConflictMsg,
    };
  }

  // 6. General / Server / Unexpected Runtime Error
  const isServer5xx = typeof httpStatus === 'number' && httpStatus >= 500;
  const safeGeneralMsg =
    !isServer5xx && !isTechnicalOrUnsafeMessage(trimmedMsg, activeLocale)
      ? trimmedMsg
      : resolveUserFacingError(apiErr || errorOrMessage, {
          locale: activeLocale,
          action: 'save',
          fallbackAr:
            fallbackMessage && !isTechnicalOrUnsafeMessage(fallbackMessage, 'ar')
              ? fallbackMessage
              : 'حدث خطأ غير متوقع أثناء محاولة الحفظ. يرجى المحاولة مرة أخرى.',
          fallbackEn:
            fallbackMessage && !isTechnicalOrUnsafeMessage(fallbackMessage, 'en')
              ? fallbackMessage
              : 'An unexpected error occurred while trying to save. Please try again.',
        }).message;

  return {
    causeCategory: 'server',
    title: isAr ? 'تعذر الحفظ' : 'Unable to Save',
    message: safeGeneralMsg,
  };
}

export interface FeedbackOptions {
  type: FeedbackType;
  title?: string;
  message: string;
  confirmText?: string;
  onClose?: () => void;
}

interface AdminFeedbackContextType {
  showFeedback: (options: FeedbackOptions) => void;
  showSuccess: (message: string, title?: string) => void;
  showError: (errorOrMessage: unknown, title?: string, fallbackMessage?: string) => void;
  showWarning: (message: string, title?: string) => void;
  showInfo: (message: string, title?: string) => void;
  closeFeedback: () => void;
}

let lastFeedbackTimestamp = 0;

export function getLastFeedbackTimestamp(): number {
  return lastFeedbackTimestamp;
}

const AdminFeedbackContext = createContext<AdminFeedbackContextType | null>(null);

export function AdminFeedbackProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    type: FeedbackType;
    title?: string;
    message: string;
    confirmText?: string;
    callback?: () => void;
  }>({
    isOpen: false,
    type: 'info',
    message: '',
  });

  const showFeedback = useCallback((options: FeedbackOptions) => {
    lastFeedbackTimestamp = Date.now();
    setDialogState({
      isOpen: true,
      type: options.type,
      title: options.title,
      message: options.message,
      confirmText: options.confirmText,
      callback: options.onClose,
    });
  }, []);

  const closeFeedback = useCallback(() => {
    setDialogState((prev) => {
      if (prev.callback) {
        prev.callback();
      }
      return { ...prev, isOpen: false, callback: undefined };
    });
  }, []);

  const showSuccess = useCallback(
    (message: string, title?: string) => {
      showFeedback({
        type: 'success',
        message,
        title: title || (isAr ? 'تم الحفظ بنجاح' : 'Success — Saved'),
      });
    },
    [showFeedback, isAr]
  );

  const showError = useCallback(
    (errorOrMessage: unknown, title?: string, fallbackMessage?: string) => {
      const resolved = resolveAdminSaveError(errorOrMessage, isAr, fallbackMessage);
      showFeedback({
        type: 'error',
        message: resolved.message,
        title: title || resolved.title,
      });
    },
    [showFeedback, isAr]
  );

  const showWarning = useCallback(
    (message: string, title?: string) => {
      showFeedback({ type: 'warning', message, title });
    },
    [showFeedback]
  );

  const showInfo = useCallback(
    (message: string, title?: string) => {
      showFeedback({ type: 'info', message, title });
    },
    [showFeedback]
  );

  return (
    <AdminFeedbackContext.Provider
      value={{
        showFeedback,
        showSuccess,
        showError,
        showWarning,
        showInfo,
        closeFeedback,
      }}
    >
      {children}
      <FeedbackDialog
        isOpen={dialogState.isOpen}
        type={dialogState.type}
        title={dialogState.title}
        message={dialogState.message}
        confirmText={dialogState.confirmText}
        onClose={closeFeedback}
      />
    </AdminFeedbackContext.Provider>
  );
}

export function useAdminFeedback() {
  const context = useContext(AdminFeedbackContext);
  if (!context) {
    throw new Error('useAdminFeedback must be used within an AdminFeedbackProvider');
  }
  return context;
}
