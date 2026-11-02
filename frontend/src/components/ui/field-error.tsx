'use client';

/**
 * Purpose: Inline form field error display, input border styling, viewport focus scrolling, and API/security-question error mapping.
 * Reused In: admin/login/page.tsx, auth/login/page.tsx, and public/admin CRUD forms.
 * Key Props/Inputs: FieldError, fieldInputClass, scrollToFieldError, extractApiFieldErrors, extractSecurityQuestionFieldErrors.
 */

import React from 'react';
import { AlertCircle } from 'lucide-react';
import { ApiError } from '@/lib/api-client';
import {
  getUserErrorMessage,
  isTechnicalOrUnsafeMessage,
  normalizeErrorLocale,
} from '@/lib/user-error';

export interface FieldErrorProps {
  id?: string;
  message?: string | null;
  className?: string;
}

/**
 * Reusable inline field error message rendered directly beneath an input field.
 */
export function FieldError({ id, message, className = '' }: FieldErrorProps) {
  if (!message) return null;

  const activeLocale = normalizeErrorLocale();
  const safeDisplayMessage = isTechnicalOrUnsafeMessage(message, undefined)
    ? getUserErrorMessage(
        message,
        activeLocale,
        'يرجى مراجعة هذا الحقل والمحاولة مرة أخرى.',
        'Please check this field and try again.'
      )
    : message;

  return (
    <p
      id={id}
      role="alert"
      aria-live="polite"
      data-field-error="true"
      className={`mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 leading-relaxed ${className}`.trim()}
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
      <span>{safeDisplayMessage}</span>
    </p>
  );
}

/**
 * Returns the border and focus-ring classes for an input based on whether it has an active field error.
 */
export function fieldInputClass(
  hasError?: string | boolean | null,
  validClasses = 'border-border-subtle focus:border-primary focus:ring-primary/40',
  errorClasses = 'border-rose-500 dark:border-rose-500/80 focus:border-rose-500 focus:ring-rose-500/30'
): string {
  return hasError ? errorClasses : validClasses;
}

/**
 * Scrolls the errored input field (and its adjacent inline error message) into the center of the user's viewport
 * and focuses the input so the user immediately sees what needs attention even on tall forms.
 */
export function scrollToFieldError(inputId?: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  window.requestAnimationFrame(() => {
    let target: HTMLElement | null = null;

    if (inputId) {
      target = document.getElementById(inputId);
    }

    if (!target) {
      target =
        (document.querySelector('[aria-invalid="true"]') as HTMLElement | null) ||
        (document.querySelector('[data-field-error="true"]') as HTMLElement | null);
    }

    if (!target) return;

    if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement
    ) {
      try {
        target.focus({ preventScroll: true });
      } catch {
        target.focus();
      }
    }
  });
}

/**
 * Extracts per-field validation errors from an ApiError (or generic error) and maps them
 * to UI field keys, falling back to `fallbackField` when the backend returns a top-level message.
 */
export function extractApiFieldErrors(
  err: unknown,
  fallbackField: string,
  fallbackMessage: string,
  keyMap: Record<string, string> = {}
): { fieldErrors: Record<string, string>; firstFieldKey: string } {
  const fieldErrors: Record<string, string> = {};
  const inferredLocale = /[\u0600-\u06FF]/.test(fallbackMessage)
    ? 'ar'
    : normalizeErrorLocale();

  if (err instanceof ApiError && err.errors && typeof err.errors === 'object') {
    for (const [rawKey, messages] of Object.entries(err.errors)) {
      const firstMsg = Array.isArray(messages) ? messages[0] : String(messages || '');
      if (!firstMsg) continue;
      const mappedKey = keyMap[rawKey] || rawKey;
      if (!fieldErrors[mappedKey]) {
        fieldErrors[mappedKey] = !isTechnicalOrUnsafeMessage(firstMsg, inferredLocale)
          ? firstMsg
          : fallbackMessage;
      }
    }
  }

  const keys = Object.keys(fieldErrors);
  if (keys.length > 0) {
    return { fieldErrors, firstFieldKey: keys[0] };
  }

  const message = getUserErrorMessage(
    err,
    inferredLocale,
    fallbackMessage,
    fallbackMessage,
    'save'
  );

  fieldErrors[fallbackField] = message;
  return { fieldErrors, firstFieldKey: fallbackField };
}

/**
 * Maps failed admin security question indices (`1..N`) from an ApiError (`failed_question_indices` or `errors.answer_{idx}`)
 * to the exact wrong answer input field(s) (`answer_1..N`, `reset_answer_1..N`, or `admin_answer_1..N`) and returns the first wrong input DOM ID.
 */
export function extractSecurityQuestionFieldErrors(
  err: unknown,
  fallbackMessage: string,
  answerKeyPrefix: 'answer_' | 'reset_answer_' | 'admin_answer_' = 'answer_',
  inputIdPrefix: 'admin-q-' | 'reset-q-' | 'auth-admin-ans-' = 'admin-q-',
  questionKeyPrefix?: 'question_' | 'admin_question_',
  questionInputIdPrefix?: 'admin-qtext-' | 'auth-admin-qtext-'
): { fieldErrors: Record<string, string>; firstInputId: string } {
  const fieldErrors: Record<string, string> = {};
  let firstInputId = '';

  if (err instanceof ApiError) {
    if (questionKeyPrefix && questionInputIdPrefix && err.errors && typeof err.errors === 'object') {
      for (const [key, rawQErr] of Object.entries(err.errors)) {
        const qMatch = key.match(/^question_(\d+)$/);
        if (!qMatch) continue;
        const idx = Number(qMatch[1]);
        if (!Number.isInteger(idx) || idx < 1) continue;
        const msg = Array.isArray(rawQErr) ? rawQErr[0] : typeof rawQErr === 'string' ? rawQErr : '';
        if (msg && msg.trim()) {
          fieldErrors[`${questionKeyPrefix}${idx}`] = msg.trim();
          if (!firstInputId) {
            firstInputId = `${questionInputIdPrefix}${idx}`;
          }
        }
      }
    }

    const failedIndices = new Set<number>();
    const rawIndices = err.data?.failed_question_indices;
    if (Array.isArray(rawIndices)) {
      for (const item of rawIndices) {
        const num = Number(item);
        if (Number.isInteger(num) && num >= 1) {
          failedIndices.add(num);
        }
      }
    }

    if (err.errors && typeof err.errors === 'object') {
      for (const key of Object.keys(err.errors)) {
        const match1Based = key.match(/^(?:reset_|admin_)?answer_(\d+)$/);
        if (match1Based) {
          const idx = Number(match1Based[1]);
          if (Number.isInteger(idx) && idx >= 1) {
            failedIndices.add(idx);
          }
          continue;
        }
        const match0Based = key.match(/^answers\.(\d+)(?:\.answer)?$/);
        if (match0Based) {
          const idx = Number(match0Based[1]) + 1;
          if (Number.isInteger(idx) && idx >= 1) {
            failedIndices.add(idx);
          }
        }
      }
    }

    const sortedIndices = Array.from(failedIndices).sort((a, b) => a - b);
    for (const idx of sortedIndices) {
      const rawFieldErr =
        err.errors?.[`answer_${idx}`] ??
        err.errors?.[`${answerKeyPrefix}${idx}`] ??
        err.errors?.[`answers.${idx - 1}.answer`] ??
        err.errors?.[`answers.${idx - 1}`];
      const fieldMsg = Array.isArray(rawFieldErr)
        ? rawFieldErr[0]
        : typeof rawFieldErr === 'string'
          ? rawFieldErr
          : '';
      fieldErrors[`${answerKeyPrefix}${idx}`] = (fieldMsg && fieldMsg.trim()) || fallbackMessage;
      if (!firstInputId) {
        firstInputId = `${inputIdPrefix}${idx}`;
      }
    }
  }

  if (Object.keys(fieldErrors).length === 0) {
    fieldErrors[`${answerKeyPrefix}1`] = fallbackMessage;
    firstInputId = `${inputIdPrefix}1`;
  }

  return { fieldErrors, firstInputId };
}
