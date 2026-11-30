import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiError } from '../lib/api-client';
import { extractSecurityQuestionFieldErrors } from '../components/ui/field-error';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_ROOT = path.resolve(__dirname, '..');

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(SRC_ROOT, relPath), 'utf8');
}

describe('Password Auth, OTP Paste Autofill & Isolated Admin Login Portal Invariants', () => {
  it('enhances InputOTP with clipboard paste digit extraction and autofill', () => {
    const inputOtpSrc = readSrc('components/ui/input-otp.tsx');
    assert.ok(inputOtpSrc.includes('handlePaste'), 'InputOTP must define handlePaste');
    assert.ok(
      inputOtpSrc.includes("clipboardData?.getData('text')"),
      'InputOTP must read clipboardData text on paste'
    );
    assert.ok(
      inputOtpSrc.includes("replace(/\\D/g, '').slice(0, maxLength)"),
      'InputOTP must strip non-digits and slice to maxLength'
    );
    assert.ok(inputOtpSrc.includes('onPaste={handlePaste}'), 'InputOTP must wire onPaste={handlePaste}');
  });

  it('exposes password login, registration, and OTP password recovery methods in useAuth', () => {
    const useAuthSrc = readSrc('hooks/useAuth.ts');
    assert.ok(useAuthSrc.includes('loginWithPassword'));
    assert.ok(useAuthSrc.includes('loginWithRememberedAccount'));
    assert.ok(useAuthSrc.includes('removeRememberedAccount'));
    assert.ok(useAuthSrc.includes('rememberedAccounts'));
    assert.ok(useAuthSrc.includes('registerWithPassword'));
    assert.ok(useAuthSrc.includes('requestPasswordReset'));
    assert.ok(useAuthSrc.includes('resetPasswordWithOtp'));
    assert.ok(useAuthSrc.includes("'/auth/login'"));
    assert.ok(useAuthSrc.includes("'/auth/login/remembered'"));
    assert.ok(useAuthSrc.includes("'/auth/remembered/revoke'"));
    assert.ok(useAuthSrc.includes("'/auth/register'"));
    assert.ok(useAuthSrc.includes("'/auth/password/forgot'"));
    assert.ok(useAuthSrc.includes("'/auth/password/reset'"));
  });

  it('implements Learner Sign In, Remember Me 1-click login, Smooth Tab/Content Transitions, Back to Main Page button, and English OTP verification without Star icon', () => {
    const learnerLoginSrc = readSrc('app/[locale]/auth/login/page.tsx');
    const siteFrameSrc = readSrc('components/layout/SiteFrame.tsx');

    // Top navbar is hidden on /auth/login and replaced by the Back to the main page tab button
    assert.ok(
      siteFrameSrc.includes('{!isAuth && <HeaderHUD />}'),
      'SiteFrame must hide HeaderHUD on auth pages'
    );
    assert.ok(
      learnerLoginSrc.includes('data-testid="auth-back-to-home"'),
      'LoginPage must render Back to the main page link'
    );
    assert.ok(learnerLoginSrc.includes('Back to the main page'));

    // Google button renders FIRST before email/password forms, and Back to Home link renders at the bottom after the auth card
    const googlePos = learnerLoginSrc.indexOf('<GoogleIdentityButton');
    const signInFormPos = learnerLoginSrc.indexOf('onSubmit={handleSignIn}');
    const signUpFormPos = learnerLoginSrc.indexOf('onSubmit={handleSignUp}');
    const backHomePos = learnerLoginSrc.indexOf('data-testid="auth-back-to-home"');
    const tabPanelPos = learnerLoginSrc.indexOf('data-testid="auth-mode-tab-panel"');
    assert.ok(
      googlePos > 0 && googlePos < signInFormPos && googlePos < signUpFormPos,
      'GoogleIdentityButton must appear first above both Sign In and Sign Up email/password forms'
    );
    assert.ok(
      backHomePos > tabPanelPos && backHomePos > signUpFormPos,
      'Back to the main page link must render at the bottom below the auth form card'
    );

    // Smooth sliding tab pill + directional content panel transition matching main page courses section
    assert.ok(learnerLoginSrc.includes('data-testid="auth-mode-slider-pill"'));
    assert.ok(learnerLoginSrc.includes('cubic-bezier(0.22, 1, 0.36, 1)'));
    assert.ok(learnerLoginSrc.includes('data-testid="auth-mode-tab-panel"'));
    assert.ok(learnerLoginSrc.includes("'--tw-enter-translate-x'"));

    // Remember Me checkbox + 1-click remembered account card after logout
    assert.ok(learnerLoginSrc.includes('data-testid="auth-remember-me-checkbox"'));
    assert.ok(learnerLoginSrc.includes('data-testid="remembered-accounts-section"'));
    assert.ok(learnerLoginSrc.includes('data-testid="remembered-account-card"'));
    assert.ok(learnerLoginSrc.includes('data-testid="remove-remembered-account-btn"'));

    // English OTP verification text & no Sparkles star icon on 6-digit email verification banner
    assert.ok(!learnerLoginSrc.includes('Sparkles'), 'LoginPage must not render Sparkles star icon on OTP banner');
    assert.ok(
      learnerLoginSrc.includes('A 6-digit verification code has been sent to'),
      'LoginPage must provide English OTP verification text when locale is en'
    );

    // Preserved lock-list features + inline per-field error handling & no DigAge logo on login
    assert.ok(learnerLoginSrc.includes('loginWithPassword'));
    assert.ok(learnerLoginSrc.includes('registerWithPassword'));
    assert.ok(learnerLoginSrc.includes('requestPasswordReset'));
    assert.ok(learnerLoginSrc.includes('resetPasswordWithOtp'));
    assert.ok(learnerLoginSrc.includes('GoogleIdentityButton'));
    assert.ok(!learnerLoginSrc.includes('DeveloperAttribution'));
    assert.ok(learnerLoginSrc.includes('FieldError'));
    assert.ok(learnerLoginSrc.includes('scrollToFieldError'));
    assert.ok(learnerLoginSrc.includes('data-testid="auth-logout-alert"'));
    assert.ok(learnerLoginSrc.includes('data-testid="auth-expired-alert"'));
    assert.ok(learnerLoginSrc.includes('AUTH_ADMIN_PORTAL_REQUIRED'));
    assert.ok(
      !learnerLoginSrc.includes('حسابات الإدارة يجب أن تسجل الدخول'),
      'Learner login portal must not disclose that an account is an administrative account'
    );
    assert.ok(
      !learnerLoginSrc.includes('Go to Admin Login Portal'),
      'Learner login portal must not render a redirect button to the admin login portal'
    );
    assert.ok(!learnerLoginSrc.includes("handleDevQuickLogin('admin@knzin.com')"));
  });

  it('implements dedicated Admin Login Portal at /admin/login with Email+Password, 3 Security Questions, Dual-Verified Password Restore, and Inline Field Errors', () => {
    const adminLoginSrc = readSrc('app/[locale]/admin/login/page.tsx');
    const learnerLoginSrc = readSrc('app/[locale]/auth/login/page.tsx');
    const fieldErrorSrc = readSrc('components/ui/field-error.tsx');

    assert.ok(adminLoginSrc.includes("'/admin/auth/login'"));
    assert.ok(adminLoginSrc.includes("'/admin/auth/verify-questions'"));
    assert.ok(adminLoginSrc.includes("'/admin/auth/password/forgot'"));
    assert.ok(adminLoginSrc.includes("'/admin/auth/password/reset'"));
    assert.ok(adminLoginSrc.includes('security_questions'));
    assert.ok(adminLoginSrc.includes('setup_security_questions'));
    assert.ok(adminLoginSrc.includes('InputOTP'));
    assert.ok(!adminLoginSrc.includes('DeveloperAttribution'));
    assert.ok(adminLoginSrc.includes('FieldError'));
    assert.ok(adminLoginSrc.includes('scrollToFieldError'));
    assert.ok(adminLoginSrc.includes('extractSecurityQuestionFieldErrors'));
    assert.ok(learnerLoginSrc.includes('extractSecurityQuestionFieldErrors'));
    assert.ok(fieldErrorSrc.includes('export function extractSecurityQuestionFieldErrors'));
    assert.ok(fieldErrorSrc.includes('failed_question_indices'));
    assert.ok(
      !adminLoginSrc.includes('setFieldErrors({ reset_answer_1: errMessage })'),
      'Admin password reset must not hardcode reset_answer_1 when another question is wrong'
    );
    assert.ok(
      (adminLoginSrc.includes('window.location.href = `/${locale}`;') || adminLoginSrc.includes("window.location.href = dest === '/' ? `/${locale}` : `/${locale}${dest}`;")),
      'Admin login must direct the authenticated admin to the main page (/${locale}) rather than forcing /admin'
    );

    // Admin login layout parity with /auth/login: Google button FIRST above email/password form, Back to Home pill at bottom
    const adminGooglePos = adminLoginSrc.indexOf('<GoogleIdentityButton');
    const adminStep1FormPos = adminLoginSrc.indexOf('onSubmit={handleStep1Submit}');
    const adminSwitchLearnerPos = adminLoginSrc.indexOf('data-testid="admin-login-switch-to-learner"');
    const adminBackHomePos = adminLoginSrc.indexOf('data-testid="admin-back-to-home"');
    assert.ok(
      adminGooglePos > 0 && adminGooglePos < adminStep1FormPos,
      'Admin login must render GoogleIdentityButton first above the admin email/password form'
    );
    assert.ok(
      adminBackHomePos > adminSwitchLearnerPos && adminLoginSrc.includes('Back to the main page'),
      'Admin login must render Back to the main page button at the bottom below the card'
    );
  });

  it('routes unauthenticated admin access, 8-hour session expiry, and admin sign-out to /[locale]/admin/login', () => {
    const adminLayoutSrc = readSrc('app/[locale]/admin/layout.tsx');
    const adminGuardSrc = readSrc('components/admin/AdminGuard.tsx');
    const adminShellSrc = readSrc('components/admin/AdminShell.tsx');

    assert.ok(adminLayoutSrc.includes('/admin/login'));
    assert.ok(adminGuardSrc.includes('/admin/login'));
    assert.ok(adminShellSrc.includes('/admin/login?expired=1'));
    assert.ok(adminShellSrc.includes('/admin/login?logged_out=1'));
  });

  it('maps wrong security question errors strictly to the wrong question input field(s) instead of question #1', () => {
    // Case 1: Question 1 is right, Question 2 is wrong, Question 3 is right
    const errQ2Only = new ApiError(
      'The wrong answer. You have 4 times left.',
      'ERR_ADMIN_QUESTIONS_FAILED',
      401,
      { answer_2: ['The wrong answer. You have 4 times left.'] },
      { failed_question_indices: [2], remaining_attempts: 4 }
    );

    const mappedQ2 = extractSecurityQuestionFieldErrors(
      errQ2Only,
      'The wrong answer. You have 4 times left.',
      'answer_',
      'admin-q-'
    );
    assert.equal(mappedQ2.fieldErrors.answer_1, undefined, 'Correct Question 1 must not show an error');
    assert.equal(mappedQ2.fieldErrors.answer_2, 'The wrong answer. You have 4 times left.');
    assert.equal(mappedQ2.fieldErrors.answer_3, undefined, 'Correct Question 3 must not show an error');
    assert.equal(mappedQ2.firstInputId, 'admin-q-2', 'Focus must scroll to Question 2 input');

    // Case 2: Question 1 is right, Question 2 and Question 3 are both wrong
    const errQ2AndQ3 = new ApiError(
      'الإجابة غير صحيحة. المحاولات المتبقية: 3.',
      'ERR_ADMIN_QUESTIONS_FAILED',
      401,
      {
        answer_2: ['الإجابة غير صحيحة. المحاولات المتبقية: 3.'],
        answer_3: ['الإجابة غير صحيحة. المحاولات المتبقية: 3.'],
      },
      { failed_question_indices: [2, 3], remaining_attempts: 3 }
    );

    const mappedQ2Q3 = extractSecurityQuestionFieldErrors(
      errQ2AndQ3,
      'الإجابة غير صحيحة. المحاولات المتبقية: 3.',
      'reset_answer_',
      'reset-q-'
    );
    assert.equal(mappedQ2Q3.fieldErrors.reset_answer_1, undefined);
    assert.equal(mappedQ2Q3.fieldErrors.reset_answer_2, 'الإجابة غير صحيحة. المحاولات المتبقية: 3.');
    assert.equal(mappedQ2Q3.fieldErrors.reset_answer_3, 'الإجابة غير صحيحة. المحاولات المتبقية: 3.');
    assert.equal(mappedQ2Q3.firstInputId, 'reset-q-2');
  });
});
