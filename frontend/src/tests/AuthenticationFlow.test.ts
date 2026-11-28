/**
 * Authentication Flow & Invariants Test
 * Verifies that user authentication is server-authoritative,
 * email OTP flow is properly wired, checkout purchase is gated,
 * and development conveniences cannot leak to production.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Authentication Flow & Invariants', () => {
  it('useAuth provides server-authoritative OTP and logout methods', () => {
    const filePath = path.resolve(__dirname, '../hooks/useAuth.ts');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('/auth/otp/send'), 'useAuth must invoke /auth/otp/send');
    assert.ok(content.includes('/auth/otp/verify'), 'useAuth must invoke /auth/otp/verify');
    assert.ok(content.includes('/auth/logout'), 'useAuth must invoke server logout endpoint /auth/logout');
    assert.ok(content.includes('sendOtp'), 'useAuth must export sendOtp function');
    assert.ok(content.includes('verifyOtp'), 'useAuth must export verifyOtp function');
  });

  it('LoginPage renders email OTP form and Google OAuth button', () => {
    const filePath = path.resolve(__dirname, '../app/[locale]/auth/login/page.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('handleSendOtp'), 'LoginPage must have handleSendOtp handler');
    assert.ok(content.includes('handleVerifyOtp'), 'LoginPage must have handleVerifyOtp handler');
    assert.ok(content.includes('handleGoogleLogin'), 'LoginPage must have Google OAuth trigger');
    assert.ok(content.includes('redirect'), 'LoginPage must preserve redirect query parameter');
  });

  it('Development quick login is strictly guarded by non-production check', () => {
    const filePath = path.resolve(__dirname, '../app/[locale]/auth/login/page.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(
      content.includes("process.env.NODE_ENV !== 'production'"),
      'Development shortcuts must be guarded by process.env.NODE_ENV !== "production"'
    );
  });

  it('CheckoutBottomSheet implements authentication gate for unauthenticated users', () => {
    const filePath = path.resolve(__dirname, '../components/checkout/CheckoutBottomSheet.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('useAuth'), 'CheckoutBottomSheet must use useAuth hook');
    assert.ok(content.includes('isLoggedIn'), 'CheckoutBottomSheet must check isLoggedIn status');
    assert.ok(
      content.includes('/auth/login'),
      'CheckoutBottomSheet must provide redirect to /auth/login for unauthenticated users'
    );
    assert.ok(
      content.includes('knzin_pending_checkout'),
      'CheckoutBottomSheet must preserve pending checkout item across authentication redirect'
    );
  });

  it('HeaderHUD renders dedicated Sign In button when user is unauthenticated', () => {
    const filePath = path.resolve(__dirname, '../components/layout/HeaderHUD.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(
      content.includes('href="/auth/login"'),
      'HeaderHUD must link to /auth/login'
    );
    assert.ok(
      content.includes('!user'),
      'HeaderHUD must conditionally render Sign In when !user'
    );
  });

  it('Course detail and lesson player views restore pending checkout after login', () => {
    const courseDetailPath = path.resolve(__dirname, '../components/course/CourseDetailClientView.tsx');
    const lessonPlayerPath = path.resolve(__dirname, '../components/lesson/LessonPlayerClientView.tsx');

    const courseContent = fs.readFileSync(courseDetailPath, 'utf8');
    const lessonContent = fs.readFileSync(lessonPlayerPath, 'utf8');

    assert.ok(
      courseContent.includes('knzin_pending_checkout'),
      'CourseDetailClientView must restore knzin_pending_checkout'
    );
    assert.ok(
      lessonContent.includes('knzin_pending_checkout'),
      'LessonPlayerClientView must restore knzin_pending_checkout'
    );
  });

  it('Secondary Google buttons route to /auth/login instead of unconfigured /auth/google/redirect when mockEmail is absent, and next.config.ts sets COOP same-origin-allow-popups', () => {
    const headerHud = fs.readFileSync(path.resolve(__dirname, '../components/layout/HeaderHUD.tsx'), 'utf8');
    const howItWorks = fs.readFileSync(path.resolve(__dirname, '../components/layout/HowItWorksModal.tsx'), 'utf8');
    const googleLoginBtn = fs.readFileSync(path.resolve(__dirname, '../components/auth/GoogleLoginButton.tsx'), 'utf8');
    const googleIdentityBtn = fs.readFileSync(path.resolve(__dirname, '../components/auth/GoogleIdentityButton.tsx'), 'utf8');
    const nextConfig = fs.readFileSync(path.resolve(__dirname, '../../next.config.ts'), 'utf8');

    assert.ok(
      !headerHud.includes('/auth/google/redirect'),
      'HeaderHUD must route handleGoogleLogin to /auth/login instead of /auth/google/redirect'
    );
    assert.ok(
      !howItWorks.includes('/auth/google/redirect'),
      'HowItWorksModal must route handleGoogleContinue to /auth/login instead of /auth/google/redirect'
    );
    assert.ok(
      googleLoginBtn.includes('if (mockEmail)') && googleLoginBtn.includes('/auth/login'),
      'GoogleLoginButton must only hit /auth/google/redirect when mockEmail is explicitly passed'
    );
    assert.ok(
      googleIdentityBtn.includes('if (mockEmail)'),
      'GoogleIdentityButton fallback must only hit /auth/google/redirect when mockEmail is explicitly passed'
    );
    assert.ok(
      nextConfig.includes('same-origin-allow-popups'),
      'next.config.ts must set Cross-Origin-Opener-Policy to same-origin-allow-popups for Google GIS popups'
    );
  });

  it('Admin login & Profile enforce 3 Security Questions, Google Auth, and email-verified remake permission', () => {
    const authLoginPage = fs.readFileSync(path.resolve(__dirname, '../app/[locale]/auth/login/page.tsx'), 'utf8');
    const adminLoginPage = fs.readFileSync(path.resolve(__dirname, '../app/[locale]/admin/login/page.tsx'), 'utf8');
    const profilePage = fs.readFileSync(path.resolve(__dirname, '../app/[locale]/profile/page.tsx'), 'utf8');
    const profileApi = fs.readFileSync(path.resolve(__dirname, '../lib/api/profile.ts'), 'utf8');

    assert.ok(
      authLoginPage.includes('/admin/auth/verify-questions') &&
        authLoginPage.includes('/admin/auth/questions/send-reset-otp'),
      'Public login page must support the 3 Admin Security Questions challenge and email remake OTP'
    );
    assert.ok(
      adminLoginPage.includes('GoogleIdentityButton') &&
        adminLoginPage.includes('/admin/auth/questions/send-reset-otp'),
      'Admin login page must support Google Sign-In and email remake OTP for security questions'
    );
    assert.ok(
      profilePage.includes('profile-admin-security-questions-card') &&
        profilePage.includes('sendAdminSecurityQuestionsOtp') &&
        profilePage.includes('updateAdminSecurityQuestions') &&
        profilePage.includes('areAllSecQuestionsFilled') &&
        profilePage.includes('canSendSecOtp') &&
        !profilePage.includes('DEV OTP:'),
      'Profile page must require all 3 security questions & answers before sending email OTP and must not render a DEV OTP div in the app'
    );
    assert.ok(
      profileApi.includes('/user/security-questions') &&
        profileApi.includes('/user/security-questions/send-otp'),
      'Profile API client must expose /user/security-questions and /user/security-questions/send-otp'
    );
  });

  it('Admin device persistence (knzin_admin_device) routes Admin logout and Sign-In CTAs to /admin/login with a Learner Sign-In escape hatch', () => {
    const adminDeviceLib = fs.readFileSync(path.resolve(__dirname, '../lib/admin/device.ts'), 'utf8');
    const useAuthHook = fs.readFileSync(path.resolve(__dirname, '../hooks/useAuth.ts'), 'utf8');
    const headerHud = fs.readFileSync(path.resolve(__dirname, '../components/layout/HeaderHUD.tsx'), 'utf8');
    const mobileNavSheet = fs.readFileSync(path.resolve(__dirname, '../components/layout/MobileNavSheet.tsx'), 'utf8');
    const profilePage = fs.readFileSync(path.resolve(__dirname, '../app/[locale]/profile/page.tsx'), 'utf8');
    const adminLoginPage = fs.readFileSync(path.resolve(__dirname, '../app/[locale]/admin/login/page.tsx'), 'utf8');
    const authLoginPage = fs.readFileSync(path.resolve(__dirname, '../app/[locale]/auth/login/page.tsx'), 'utf8');

    assert.ok(
      adminDeviceLib.includes('knzin_admin_device') &&
        adminDeviceLib.includes('isRegisteredAdminDevice') &&
        adminDeviceLib.includes('markAsAdminDevice') &&
        adminDeviceLib.includes('ipAddress') &&
        adminDeviceLib.includes('deviceFingerprint'),
      'admin/device.ts must persist knzin_admin_device with deviceFingerprint and ipAddress in localStorage'
    );
    assert.ok(
      useAuthHook.includes('markAsAdminDevice') &&
        !useAuthHook.includes("removeItem('knzin_admin_device')"),
      'useAuth must mark admin devices and never clear knzin_admin_device on logout'
    );
    assert.ok(
      headerHud.includes('/admin/login?logged_out=1') &&
        headerHud.includes("isAdminDevice ? '/admin/login' : '/auth/login'") &&
        headerHud.includes('loginHref={loginHref}'),
      'HeaderHUD must redirect Admin logouts to /admin/login?logged_out=1 and route Sign-In to /admin/login on Admin devices'
    );
    assert.ok(
      mobileNavSheet.includes("loginHref = '/auth/login'") &&
        mobileNavSheet.includes('href={loginHref}'),
      'MobileNavSheet must accept loginHref and route Sign-In to /admin/login on Admin devices'
    );
    assert.ok(
      profilePage.includes('/admin/login?logged_out=1'),
      'ProfilePage must redirect Admin logouts to /admin/login?logged_out=1'
    );
    assert.ok(
      adminLoginPage.includes('/auth/login?mode=learner') &&
        adminLoginPage.includes('markAsAdminDevice'),
      'Admin login page must mark device on auth and provide /auth/login?mode=learner escape hatch'
    );
    assert.ok(
      authLoginPage.includes("searchParams.get('mode') === 'learner'") &&
        authLoginPage.includes('isRegisteredAdminDevice()'),
      'Learner auth login page must redirect registered Admin devices to /admin/login unless ?mode=learner is passed'
    );
  });

  it('GoogleIdentityButton uses runtime /auth/google/config without hardcoded Render Client ID, preserves admin fallback redirects, and VPS deploy templates use valid knzin.com GSI origins', () => {
    const googleIdentityBtn = fs.readFileSync(path.resolve(__dirname, '../components/auth/GoogleIdentityButton.tsx'), 'utf8');
    const headerHud = fs.readFileSync(path.resolve(__dirname, '../components/layout/HeaderHUD.tsx'), 'utf8');
    const hostingerDoc = fs.readFileSync(path.resolve(__dirname, '../../../HOSTINGER_DEPLOYMENT.md'), 'utf8');
    const backendEnvExample = fs.readFileSync(path.resolve(__dirname, '../../../backend/.env.example'), 'utf8');
    const frontendEnvExample = fs.readFileSync(path.resolve(__dirname, '../../../frontend/.env.example'), 'utf8');

    assert.ok(
      !googleIdentityBtn.includes('DEFAULT_CLIENT_ID') &&
        !googleIdentityBtn.includes('118096304294-3vikmbr2diolhadj2q6lbo4647umueav'),
      'GoogleIdentityButton must not hardcode the Render staging Client ID fallback'
    );
    assert.ok(
      googleIdentityBtn.includes("'/auth/google/config'") &&
        googleIdentityBtn.includes('returnPath'),
      'GoogleIdentityButton must resolve authoritative Client ID from /auth/google/config and include returnPath in fallback OAuth state'
    );
    assert.ok(
      headerHud.includes("pathname.includes('/admin/login')") &&
        headerHud.includes('safeReturnPath'),
      'HeaderHUD must ignore /admin/login #id_token hashes and forward root fallback redirects back to the originating learner or admin login route'
    );
    assert.ok(
      !hostingerDoc.includes('GOOGLE_REDIRECT_URI="${FRONTEND_URL}/api/auth/callback/google"') &&
        !hostingerDoc.includes('https://yourdomain.com/api/auth/callback/google') &&
        !backendEnvExample.includes('/api/auth/callback/google'),
      'HOSTINGER_DEPLOYMENT.md and backend/.env.example must not configure the non-existent /api/auth/callback/google route'
    );
    assert.ok(
      hostingerDoc.includes('https://knzin.com') &&
        hostingerDoc.includes('https://www.knzin.com') &&
        backendEnvExample.includes('https://knzin.com') &&
        frontendEnvExample.includes('NEXT_PUBLIC_SITE_URL=https://knzin.com'),
      'Deployment templates and Hostinger guide must align with https://knzin.com'
    );
    assert.ok(
      googleIdentityBtn.includes('new AbortController()') &&
        googleIdentityBtn.includes('hasVisibleGsiIframe') &&
        googleIdentityBtn.includes("window.location.protocol !== 'https:'"),
      'GoogleIdentityButton must enforce a config fetch timeout, verify a visible GSI iframe before hiding fallback, and skip GSI on plain HTTP origins'
    );
  });
});
