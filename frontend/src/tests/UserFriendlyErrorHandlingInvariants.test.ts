/**
 * User-Friendly Error Handling & CWE-209 Firewall Invariants
 * Verifies that technical/runtime/SQL/HTTP error strings never reach non-technical users
 * across crash boundaries, API responses, inline field errors, or Admin FeedbackDialog modals.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiError } from '../lib/api-client';
import {
  getUserErrorMessage,
  isChunkLoadError,
  isTechnicalOrUnsafeMessage,
  resolveUserFacingError,
} from '../lib/user-error';
import { resolveAdminSaveError } from '../components/admin/AdminFeedbackContext';
import { extractApiFieldErrors } from '../components/ui/field-error';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcDir = path.resolve(__dirname, '..');

describe('User-Friendly Error Handling & Technical-Leak Firewall Invariants', () => {
  it('blocks every class of JavaScript runtime, bundler, HTTP, and SQL/PHP exception from reaching users', () => {
    const technicalPayloads = [
      new TypeError("Cannot read properties of undefined (reading 'length')"),
      new ReferenceError('categoryTabs is not defined'),
      new TypeError('x.map is not a function'),
      new SyntaxError('Unexpected token < in JSON at position 0'),
      new Error('HTTP Error 500'),
      new Error('HTTP 403'),
      new Error('Blob HTTP 404'),
      new Error('Unable to fetch valid PDF bytes from any candidate URL'),
      new Error('Request failed'),
      new Error('Server Error'),
      new Error('The given data was invalid.'),
      new Error('SQLSTATE[23000]: Integrity constraint violation: 1062 Duplicate entry'),
      new Error('No query results for model [App\\Models\\Course] 999'),
      new Error('Call to a member function length() on null in /var/www/app/Services/OrderService.php:142'),
      new Error('Missing capability: manage_platform_settings'),
    ];

    for (const payload of technicalPayloads) {
      assert.equal(
        isTechnicalOrUnsafeMessage(payload.message, 'ar'),
        true,
        `Expected AR firewall to block: ${payload.message}`
      );
      assert.equal(
        isTechnicalOrUnsafeMessage(payload.message, 'en'),
        true,
        `Expected EN firewall to block: ${payload.message}`
      );

      const arMsg = getUserErrorMessage(payload, 'ar');
      const enMsg = getUserErrorMessage(payload, 'en');

      assert.match(arMsg, /[\u0600-\u06FF]/, `Expected Arabic user copy for: ${payload.message}`);
      assert.ok(!arMsg.includes('undefined'), `Arabic message leaked 'undefined': ${arMsg}`);
      assert.ok(!arMsg.includes('categoryTabs'), `Arabic message leaked identifier: ${arMsg}`);
      assert.ok(!arMsg.includes('SQLSTATE'), `Arabic message leaked SQLSTATE: ${arMsg}`);

      assert.ok(!/[\u0600-\u06FF]/.test(enMsg), `English message leaked Arabic script: ${enMsg}`);
      assert.ok(!enMsg.includes('undefined'), `English message leaked 'undefined': ${enMsg}`);
      assert.ok(!enMsg.includes('SQLSTATE'), `English message leaked SQLSTATE: ${enMsg}`);
      assert.ok(!enMsg.includes('manage_platform_settings'), `English message leaked capability slug: ${enMsg}`);
    }
  });

  it('enforces cross-locale isolation while preserving valid human-readable domain messages (including brand names)', () => {
    // Valid Arabic message with Latin brand name must be preserved on /ar
    const googleAr = new ApiError(
      'تسجيل الدخول عبر Google غير متاح حالياً. يرجى استخدام البريد الإلكتروني.',
      'ERR_GOOGLE_AUTH_UNAVAILABLE',
      503
    );
    // Note: 503 with known code maps through KNOWN_CODE_COPY preserving safeServerMsg
    const resolvedGoogleAr = resolveUserFacingError(googleAr, { locale: 'ar' });
    assert.ok(resolvedGoogleAr.message.includes('Google'));
    assert.match(resolvedGoogleAr.message, /[\u0600-\u06FF]/);

    // English-only message arriving on /ar must be replaced with Arabic
    const englishLeakOnAr = new ApiError('Invalid verification code.', 'ERR_FAIL', 400);
    const arSafe = getUserErrorMessage(
      englishLeakOnAr,
      'ar',
      'رمز التحقق غير صحيح أو منتهي الصلاحية.',
      'Invalid verification code.'
    );
    assert.equal(arSafe, 'رمز التحقق غير صحيح أو منتهي الصلاحية.');

    // Arabic-only message arriving on /en must be replaced with English
    const arabicLeakOnEn = new ApiError('بيانات طلب السحب غير مكتملة.', 'ERR_VALIDATION', 422);
    const enSafe = getUserErrorMessage(arabicLeakOnEn, 'en');
    assert.ok(!/[\u0600-\u06FF]/.test(enSafe), `Expected pure English message, got: ${enSafe}`);
  });

  it('detects stale deployment chunk errors for full-reload recovery', () => {
    const chunkErr = new Error('Loading chunk app/[locale]/page-8f3c2a failed.');
    chunkErr.name = 'ChunkLoadError';
    assert.equal(isChunkLoadError(chunkErr), true);

    const dynamicImportErr = new TypeError('Failed to fetch dynamically imported module: /_next/static/chunks/123.js');
    assert.equal(isChunkLoadError(dynamicImportErr), true);

    const resolvedAr = resolveUserFacingError(chunkErr, { locale: 'ar' });
    assert.equal(resolvedAr.category, 'chunk_outdated');
    assert.equal(resolvedAr.isRetryable, true);
  });

  it('sanitizes technical errors inside Admin resolveAdminSaveError and extractApiFieldErrors', () => {
    const runtimeAdminErr = resolveAdminSaveError(
      new TypeError("Cannot read properties of undefined (reading 'length')"),
      true,
      'تعذّر حفظ التعديلات حالياً.'
    );
    assert.equal(runtimeAdminErr.causeCategory, 'server');
    assert.ok(!runtimeAdminErr.message.includes('undefined'));
    assert.match(runtimeAdminErr.message, /[\u0600-\u06FF]/);

    const permAdminErr = resolveAdminSaveError(
      new ApiError('Missing capability: manage_platform_settings', 'ERR_FORBIDDEN', 403),
      false
    );
    assert.equal(permAdminErr.causeCategory, 'permission');
    assert.ok(!permAdminErr.message.includes('manage_platform_settings'), 'Must strip internal capability slug');

    const { fieldErrors } = extractApiFieldErrors(
      new ReferenceError('categoryTabs is not defined'),
      'email',
      'يرجى التحقق من البريد الإلكتروني والمحاولة مرة أخرى.'
    );
    assert.equal(fieldErrors.email, 'يرجى التحقق من البريد الإلكتروني والمحاولة مرة أخرى.');
  });

  it('guarantees [locale]/error.tsx and app/global-error.tsx never render error.message/stack and obey React hook & Law 2 rules', () => {
    const localeErrorSrc = fs.readFileSync(path.resolve(srcDir, 'app/[locale]/error.tsx'), 'utf8');
    const globalErrorSrc = fs.readFileSync(path.resolve(srcDir, 'app/global-error.tsx'), 'utf8');

    for (const [label, src] of [
      ['app/[locale]/error.tsx', localeErrorSrc],
      ['app/global-error.tsx', globalErrorSrc],
    ] as const) {
      assert.ok(!src.includes('{error.message}'), `${label} must never render {error.message}`);
      assert.ok(!src.includes('{error?.message}'), `${label} must never render {error?.message}`);
      assert.ok(!src.includes('error.stack'), `${label} must never render error.stack`);
      assert.ok(!src.includes('bg-destructive/10'), `${label} must obey MASTER.md Law 2 (no monochrome tint soup)`);
      assert.ok(!src.includes('كَنزين'), `${label} must obey DEC-021 orthography (كنزين without fatha)`);
    }

    assert.ok(
      !localeErrorSrc.includes('useSiteWideCms()'),
      '[locale]/error.tsx must read QueryClientContext cache safely without try/catch around a hook'
    );
    assert.ok(
      localeErrorSrc.includes('QueryClientContext'),
      '[locale]/error.tsx must read cached CMS notices safely via QueryClientContext'
    );
  });
});
