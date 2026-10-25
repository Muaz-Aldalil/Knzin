/**
 * Admin Feedback Dialog Invariants
 * Verifies that all admin notifications and feedback use modern accessible modal dialogs
 * instead of native window.alert(), providing high UX, RTL support, keyboard accessibility,
 * and automatic diagnostic cause classification (Internet Disconnection, Permission Withdrawn,
 * Session Expired, Validation Error, and Conflict/Server Error).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiError } from '../lib/api-client';
import { resolveAdminSaveError } from '../components/admin/AdminFeedbackContext';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcDir = path.resolve(__dirname, '..');

describe('Admin Feedback Dialog Invariants', () => {
  it('AdminShell wraps the admin surface with AdminFeedbackProvider', () => {
    const shellPath = path.resolve(srcDir, 'components/admin/AdminShell.tsx');
    const content = fs.readFileSync(shellPath, 'utf8');

    assert.ok(
      content.includes('AdminFeedbackProvider'),
      'AdminShell must wrap children with AdminFeedbackProvider'
    );
  });

  it('FeedbackDialog implements accessible modal attributes, keyboard handlers, and Save/Unable-to-Save defaults', () => {
    const dialogPath = path.resolve(srcDir, 'components/admin/FeedbackDialog.tsx');
    const content = fs.readFileSync(dialogPath, 'utf8');

    assert.ok(content.includes('role="dialog"'), 'FeedbackDialog must specify role="dialog"');
    assert.ok(content.includes('aria-modal="true"'), 'FeedbackDialog must specify aria-modal="true"');
    assert.ok(content.includes("'Escape'"), 'FeedbackDialog must handle Escape key');
    assert.ok(content.includes('Success — Saved'), 'FeedbackDialog must provide clear Success — Saved default title');
    assert.ok(content.includes('Unable to Save'), 'FeedbackDialog must provide clear Unable to Save default title');
  });

  it('AdminFeedbackContext exports standard feedback dispatchers and resolveAdminSaveError', () => {
    const contextPath = path.resolve(srcDir, 'components/admin/AdminFeedbackContext.tsx');
    const content = fs.readFileSync(contextPath, 'utf8');

    assert.ok(content.includes('showSuccess'), 'Must export showSuccess helper');
    assert.ok(content.includes('showError'), 'Must export showError helper');
    assert.ok(content.includes('showWarning'), 'Must export showWarning helper');
    assert.ok(content.includes('showInfo'), 'Must export showInfo helper');
    assert.ok(content.includes('resolveAdminSaveError'), 'Must export resolveAdminSaveError diagnostic helper');
  });

  it('resolveAdminSaveError accurately diagnoses Internet Disconnection, Permission Withdrawn (403), Session Expired (401), and Validation (422)', () => {
    // 1. Internet Disconnection
    const netErrEn = resolveAdminSaveError(
      new ApiError('Failed to fetch', 'ERR_NETWORK_OFFLINE', 0),
      false
    );
    assert.equal(netErrEn.causeCategory, 'network');
    assert.ok(netErrEn.title.includes('Unable to Save — Internet Disconnected'));
    assert.ok(netErrEn.message.includes('internet connection'));

    const netErrAr = resolveAdminSaveError(
      new ApiError('تعذر الاتصال بالخادم', 'ERR_NETWORK_OFFLINE', 0),
      true
    );
    assert.equal(netErrAr.causeCategory, 'network');
    assert.ok(netErrAr.title.includes('تعذر الحفظ — انقطاع الاتصال بالإنترنت'));

    // 2. Permission Withdrawn (403)
    const permErrEn = resolveAdminSaveError(
      new ApiError('Missing capability: manage_platform_settings', 'ERR_FORBIDDEN', 403),
      false
    );
    assert.equal(permErrEn.causeCategory, 'permission');
    assert.ok(permErrEn.title.includes('Unable to Save — Permission Withdrawn'));
    assert.ok(permErrEn.message.includes('permission'));

    const permErrAr = resolveAdminSaveError(
      new ApiError('Forbidden', 'ERR_FORBIDDEN', 403),
      true
    );
    assert.equal(permErrAr.causeCategory, 'permission');
    assert.ok(permErrAr.title.includes('تعذر الحفظ — تم سحب الصلاحية'));

    // 3. Session Expired (401)
    const sessErrEn = resolveAdminSaveError(
      new ApiError('Unauthenticated.', 'ERR_UNAUTHORIZED', 401),
      false
    );
    assert.equal(sessErrEn.causeCategory, 'session');
    assert.ok(sessErrEn.title.includes('Unable to Save — Session Expired'));

    // 4. Validation Error (422)
    const valErrEn = resolveAdminSaveError(
      new ApiError('The given data was invalid.', 'ERR_VALIDATION', 422, {
        title_ar: ['The Arabic title field is required.'],
      }),
      false
    );
    assert.equal(valErrEn.causeCategory, 'validation');
    assert.ok(valErrEn.title.includes('Unable to Save — Validation Error'));
    assert.equal(valErrEn.message, 'The Arabic title field is required.');
  });

  it('CmsFormLayout and all Admin forms wire useAdminFeedback for universal Save confirmation dialogs', () => {
    const requiredFiles = [
      'components/admin/cms/CmsFormLayout.tsx',
      'components/admin/SettingsForm.tsx',
      'components/admin/ApprovalForm.tsx',
      'components/admin/AwardForm.tsx',
      'components/admin/WinnerMetadataForm.tsx',
      'app/[locale]/admin/draws/[id]/page.tsx',
      'app/[locale]/admin/draws/new/page.tsx',
      'app/[locale]/admin/payouts/page.tsx',
    ];

    for (const relPath of requiredFiles) {
      const fullPath = path.resolve(srcDir, relPath);
      const content = fs.readFileSync(fullPath, 'utf8');
      assert.ok(
        content.includes('useAdminFeedback'),
        `${relPath} must integrate useAdminFeedback for Save confirmation dialogs`
      );
      assert.ok(
        content.includes('showSuccess') && content.includes('showError'),
        `${relPath} must invoke both showSuccess and showError on Save actions`
      );
    }
  });

  it('Admin course detail editor uses showSuccess for part updates instead of native alert', () => {
    const courseEditPath = path.resolve(srcDir, 'app/[locale]/admin/courses/[id]/page.tsx');
    const content = fs.readFileSync(courseEditPath, 'utf8');

    assert.ok(
      !content.includes('alert('),
      'Course detail page must not use native alert()'
    );
    assert.ok(
      content.includes('showSuccess(isAr ? \'تم تحديث الجزء التدريبي بنجاح.\' : \'Training part updated successfully.\')'),
      'Course detail page must use showSuccess for training part update'
    );
  });

  it('Guarantees ZERO native alert() calls across all frontend/src production code', () => {
    function findAlertsInDir(dir: string, results: string[] = []): string[] {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== 'tests') {
            findAlertsInDir(fullPath, results);
          }
        } else if (
          (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx') || entry.name.endsWith('.js') || entry.name.endsWith('.jsx'))
        ) {
          const fileContent = fs.readFileSync(fullPath, 'utf8');
          // Match alert(...) as a function call
          if (/\balert\(/.test(fileContent)) {
            results.push(fullPath);
          }
        }
      }
      return results;
    }

    const offendingFiles = findAlertsInDir(srcDir);
    assert.deepEqual(
      offendingFiles,
      [],
      `Found native alert() calls in production files: ${offendingFiles.join(', ')}`
    );
  });
});
