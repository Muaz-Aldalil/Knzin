'use client';

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { useLocale } from 'next-intl';
import { useAuth, RememberedAccount } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api-client';
import { fetchAdminCapabilities } from '@/lib/admin/access';
import { resolvePostLoginDestination } from '@/lib/auth-redirect';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User as UserIcon,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Loader2,
  KeyRound,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  X,
  PlusCircle,
} from 'lucide-react';
import { DeveloperAttribution } from '@/components/layout/DeveloperAttribution';
import GoogleIdentityButton from '@/components/auth/GoogleIdentityButton';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from '@/components/ui/input-otp';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'otp_verify' | 'otp_reset';

function LoginContent() {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRedirect = searchParams.get('redirect');
  const isLoggedOut = searchParams.get('logged_out') === '1';
  const isExpired = searchParams.get('expired') === '1';

  const {
    isLoggedIn,
    rememberedAccounts,
    loginWithPassword,
    loginWithRememberedAccount,
    removeRememberedAccount,
    registerWithPassword,
    requestPasswordReset,
    resetPasswordWithOtp,
    sendOtp,
    verifyOtp,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [useAnotherAccount, setUseAnotherAccount] = useState(false);
  const [signingInRememberedEmail, setSigningInRememberedEmail] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Smooth Apple-style sliding tab pill + directional panel transition (matching CatalogClientView.tsx)
  const tabTrackRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Map<'signin' | 'signup', HTMLButtonElement>>(new Map());
  const hasUserSwitchedTabRef = useRef<boolean>(false);
  const [tabSlideDirection, setTabSlideDirection] = useState<'forward' | 'backward' | 'none'>('none');
  const [sliderMetrics, setSliderMetrics] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
    ready: boolean;
    animate: boolean;
  }>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    ready: false,
    animate: false,
  });

  const registerTabButtonRef = useCallback(
    (tabKey: 'signin' | 'signup') => (node: HTMLButtonElement | null) => {
      if (node) {
        tabButtonRefs.current.set(tabKey, node);
      } else {
        tabButtonRefs.current.delete(tabKey);
      }
    },
    []
  );

  const handleSelectAuthTab = useCallback(
    (nextTab: 'signin' | 'signup') => {
      if (nextTab === mode) return;
      hasUserSwitchedTabRef.current = true;
      setTabSlideDirection(nextTab === 'signup' ? 'forward' : 'backward');
      setMode(nextTab);
      setError(null);
      setInfoMessage(null);
    },
    [mode]
  );

  const measureActiveTab = useCallback(() => {
    if (mode !== 'signin' && mode !== 'signup') return;
    const trackEl = tabTrackRef.current;
    const activeBtn = tabButtonRefs.current.get(mode);
    if (!trackEl || !activeBtn) return;

    const trackWidth = trackEl.offsetWidth;
    const btnOffsetLeft = activeBtn.offsetLeft;
    const btnOffsetTop = activeBtn.offsetTop;
    const btnWidth = activeBtn.offsetWidth;
    const btnHeight = activeBtn.offsetHeight;

    if (btnWidth <= 0 || btnHeight <= 0) return;

    const x = isRtl ? btnOffsetLeft + btnWidth - trackWidth : btnOffsetLeft;
    const y = btnOffsetTop;

    setSliderMetrics((prev) => {
      const shouldAnimate = hasUserSwitchedTabRef.current && prev.ready;
      if (
        prev.ready &&
        prev.x === x &&
        prev.y === y &&
        prev.width === btnWidth &&
        prev.height === btnHeight &&
        prev.animate === shouldAnimate
      ) {
        return prev;
      }
      return {
        x,
        y,
        width: btnWidth,
        height: btnHeight,
        ready: true,
        animate: shouldAnimate,
      };
    });
  }, [mode, isRtl]);

  useEffect(() => {
    measureActiveTab();

    const handleResize = () => {
      measureActiveTab();
    };
    window.addEventListener('resize', handleResize);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        measureActiveTab();
      });
      if (tabTrackRef.current) {
        resizeObserver.observe(tabTrackRef.current);
      }
      if (mode === 'signin' || mode === 'signup') {
        const activeBtn = tabButtonRefs.current.get(mode);
        if (activeBtn) {
          resizeObserver.observe(activeBtn);
        }
      }
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, [measureActiveTab, mode]);

  const [isRedirecting, setIsRedirecting] = useState(false);
  const navigatedRef = useRef(false);

  const goToDestination = useCallback(async () => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    setIsRedirecting(true);

    const capabilities = await fetchAdminCapabilities();
    const destination = resolvePostLoginDestination({
      redirect: requestedRedirect,
      isAdmin: capabilities !== null,
    });
    router.replace(destination as any);
  }, [requestedRedirect, router]);

  useEffect(() => {
    if (isLoggedIn) {
      void goToDestination();
    }
  }, [isLoggedIn, goToDestination]);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const isDemoLoginEnabled =
    process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === 'true' ||
    process.env.NODE_ENV !== 'production' ||
    (mounted && (
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname.endsWith('netlify.app')
    ));

  const isGoogleAuthEnabled =
    process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === 'true' ||
    process.env.NODE_ENV !== 'production' ||
    (mounted && window.location.hostname.endsWith('netlify.app'));

  const handleApiError = (err: unknown, fallbackAr: string, fallbackEn: string) => {
    if (err instanceof ApiError) {
      if (err.code === 'AUTH_ADMIN_PORTAL_REQUIRED') {
        setError(
          isRtl
            ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
            : 'Invalid email or password.'
        );
        return;
      }
      if (err.code === 'AUTH_ACCOUNT_EXISTS') {
        setError(
          isRtl
            ? 'هذا البريد الإلكتروني مسجل بحساب مسبقاً. يرجى تسجيل الدخول بكلمة المرور الخاصة بك.'
            : 'An account with this email already exists. Please sign in with your password.'
        );
        return;
      }
      if (err.code === 'AUTH_REMEMBER_TOKEN_EXPIRED' || err.code === 'AUTH_REMEMBER_TOKEN_INVALID') {
        setError(
          isRtl
            ? 'انتهت صلاحية الدخول السريع لهذا الحساب. يرجى إدخال كلمة المرور للمتابعة.'
            : 'Quick sign-in for this account has expired. Please enter your password to continue.'
        );
        return;
      }
      const rawMsg = err.message || '';
      const hasArabicChars = /[\u0600-\u06FF]/.test(rawMsg);
      if (!isRtl && hasArabicChars) {
        setError(fallbackEn);
      } else {
        setError(rawMsg || (isRtl ? fallbackAr : fallbackEn));
      }
    } else {
      setError(isRtl ? 'حدث خطأ في الاتصال بالخادم.' : 'A network connection error occurred.');
    }
  };

  // 1-Click Sign In via Remembered Account Card
  const handleRememberedAccountLogin = async (account: RememberedAccount) => {
    setSigningInRememberedEmail(account.email);
    setIsLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      await loginWithRememberedAccount(account.email);
    } catch (err) {
      setEmail(account.email);
      setUseAnotherAccount(true);
      handleApiError(
        err,
        'انتهت صلاحية الدخول السريع لهذا الحساب. يرجى إدخال كلمة المرور للمتابعة.',
        'Quick sign-in for this account has expired. Please enter your password to continue.'
      );
    } finally {
      setSigningInRememberedEmail(null);
      setIsLoading(false);
    }
  };

  // Mode 1: Sign In with Email + Password
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = email.trim().toLowerCase();

    if (!targetEmail || !targetEmail.includes('@') || !targetEmail.includes('.')) {
      setError(isRtl ? 'يرجى إدخال عنوان بريد إلكتروني صالح.' : 'Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError(isRtl ? 'يرجى إدخال كلمة المرور الخاصة بك.' : 'Please enter your password.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      const res = await loginWithPassword(targetEmail, password, rememberMe);
      if (res.requires_otp) {
        setEmail(targetEmail);
        setCode('');
        setMode('otp_verify');
        setInfoMessage(
          isRtl
            ? `تم إرسال رمز التحقق (6 أرقام) إلى ${targetEmail} لتفعيل كلمة المرور.`
            : `A 6-digit verification code was sent to ${targetEmail} to activate your password.`
        );
      }
    } catch (err) {
      handleApiError(
        err,
        'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
        'Invalid email or password.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Mode 2: Create Account with Email + Password -> OTP Verification
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = email.trim().toLowerCase();

    if (!targetEmail || !targetEmail.includes('@') || !targetEmail.includes('.')) {
      setError(isRtl ? 'يرجى إدخال عنوان بريد إلكتروني صالح.' : 'Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setError(
        isRtl
          ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.'
          : 'Password must be at least 8 characters long.'
      );
      return;
    }

    if (password !== passwordConfirmation) {
      setError(
        isRtl
          ? 'تأكيد كلمة المرور غير مطابق لكلمة المرور.'
          : 'Password confirmation does not match.'
      );
      return;
    }

    setIsLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      await registerWithPassword(
        targetEmail,
        password,
        passwordConfirmation,
        displayName
      );
      setEmail(targetEmail);
      setCode('');
      setMode('otp_verify');
      setInfoMessage(
        isRtl
          ? `تم إرسال رمز التحقق المكون من 6 أرقام إلى ${targetEmail} لتأكيد الحساب.`
          : `A 6-digit verification code has been sent to ${targetEmail} to verify your account.`
      );
    } catch (err) {
      handleApiError(
        err,
        'تعذر إنشاء الحساب. يرجى التحقق من البيانات والمحاولة مرة أخرى.',
        'Could not create account. Please check your details and try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Verify 6-digit OTP to complete registration or first-time password activation
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();

    if (cleanCode.length !== 6) {
      setError(isRtl ? 'رمز التحقق يجب أن يتكون من 6 أرقام.' : 'Verification code must be 6 digits.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await verifyOtp(email, cleanCode, password || undefined, rememberMe);
    } catch (err) {
      handleApiError(
        err,
        'رمز التحقق غير صحيح أو انتهت صلاحيته.',
        'Invalid or expired verification code.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Mode 3a: Request Password Reset OTP
  const handleForgotPasswordRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = email.trim().toLowerCase();

    if (!targetEmail || !targetEmail.includes('@') || !targetEmail.includes('.')) {
      setError(isRtl ? 'يرجى إدخال عنوان بريد إلكتروني صالح.' : 'Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      await requestPasswordReset(targetEmail);
      setEmail(targetEmail);
      setCode('');
      setPassword('');
      setPasswordConfirmation('');
      setMode('otp_reset');
      setInfoMessage(
        isRtl
          ? `تم إرسال رمز استعادة كلمة المرور (6 أرقام) إلى ${targetEmail}.`
          : `A 6-digit password recovery code has been sent to ${targetEmail}.`
      );
    } catch (err) {
      handleApiError(
        err,
        'فشل إرسال رمز استعادة كلمة المرور.',
        'Failed to send password recovery code.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Mode 3b: Complete Password Reset with 6-digit OTP + New Password
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();

    if (cleanCode.length !== 6) {
      setError(isRtl ? 'رمز التحقق يجب أن يتكون من 6 أرقام.' : 'Verification code must be 6 digits.');
      return;
    }

    if (password.length < 8) {
      setError(
        isRtl
          ? 'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.'
          : 'New password must be at least 8 characters long.'
      );
      return;
    }

    if (password !== passwordConfirmation) {
      setError(
        isRtl
          ? 'تأكيد كلمة المرور غير مطابق.'
          : 'Password confirmation does not match.'
      );
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await resetPasswordWithOtp(email, cleanCode, password, passwordConfirmation);
    } catch (err) {
      handleApiError(
        err,
        'تعذر إعادة تعيين كلمة المرور. يرجى التأكد من صحة الرمز.',
        'Failed to reset password. Please check your verification code.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (mode === 'otp_reset') {
        await requestPasswordReset(email);
      } else {
        await sendOtp(email, password || undefined);
      }
      setInfoMessage(
        isRtl
          ? `تم إعادة إرسال رمز التحقق إلى ${email}`
          : `Verification code resent to ${email}`
      );
    } catch (err) {
      handleApiError(err, 'فشل إعادة إرسال الرمز.', 'Failed to resend code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    void goToDestination();
  };

  // DEV Mock Data Autofill for Student Account Only (Admin has its own dedicated portal)
  const handleDevStudentFillAndLogin = async () => {
    const demoEmail = 'mock_student@example.com';
    const demoPassword = 'Student@123456';
    setMode('signin');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    setInfoMessage(null);
    setIsLoading(true);
    try {
      await loginWithPassword(demoEmail, demoPassword, rememberMe);
    } catch (err) {
      handleApiError(err, 'حدث خطأ أثناء تسجيل الدخول التجريبي.', 'Error during demo sign in.');
      setIsLoading(false);
    }
  };

  const showRememberedAccountsView =
    mode === 'signin' && rememberedAccounts.length > 0 && !useAnotherAccount;

  if (isRedirecting) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center gap-3 px-4" role="status" aria-live="polite">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm font-semibold text-content-secondary">
          {isRtl ? 'جارِ تسجيل دخولك...' : 'Signing you in...'}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex flex-col items-center justify-center px-4 py-6 sm:py-10 sm:px-6 lg:px-8">
      {/* Top Tab Button: Back to the main page (No HeaderHUD navbar on /auth/login) */}
      <div className="w-full max-w-md mb-4 flex items-center justify-start">
        <Link
          href={`/${locale}`}
          data-testid="auth-back-to-home"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-surface hover:bg-surface-secondary border border-border-subtle text-xs sm:text-sm font-bold text-content-secondary hover:text-content-primary shadow-2xs transition-all cursor-pointer active:scale-[0.98]"
        >
          {isRtl ? (
            <ArrowRight className="w-4 h-4 text-primary shrink-0" />
          ) : (
            <ArrowLeft className="w-4 h-4 text-primary shrink-0" />
          )}
          <span>{isRtl ? 'العودة إلى الصفحة الرئيسية' : 'Back to the main page'}</span>
        </Link>
      </div>

      <div className="w-full max-w-md bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-sm overflow-hidden">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-content-primary transition-all duration-300">
            {mode === 'signin' && (isRtl ? 'تسجيل الدخول إلى حسابك' : 'Sign In to Your Account')}
            {mode === 'signup' && (isRtl ? 'إنشاء حساب جديد' : 'Create a New Account')}
            {mode === 'forgot' && (isRtl ? 'استعادة كلمة المرور' : 'Restore Your Password')}
            {mode === 'otp_verify' && (isRtl ? 'تأكيد البريد الإلكتروني' : 'Verify Your Email')}
            {mode === 'otp_reset' && (isRtl ? 'تعيين كلمة مرور جديدة' : 'Set a New Password')}
          </h1>

          <p className="mt-2 text-sm text-content-secondary transition-all duration-300">
            {mode === 'signin' &&
              (showRememberedAccountsView
                ? isRtl
                  ? 'اختر حسابك المحفوظ لتسجيل الدخول الفوري بنقرة واحدة.'
                  : 'Select your remembered account to sign in immediately with one click.'
                : isRtl
                ? 'أدخل بريدك الإلكتروني وكلمة المرور للوصول الآمن إلى لوحة المتدرب.'
                : 'Enter your email and password to securely access your learner dashboard.')}
            {mode === 'signup' &&
              (isRtl
                ? 'أنشئ كلمة مرور قوية لحسابك وسنرسل رمز تحقق لتأكيد بريدك الإلكتروني.'
                : 'Create a strong password and we will send a 6-digit code to verify your email.')}
            {mode === 'forgot' &&
              (isRtl
                ? 'أدخل بريدك الإلكتروني لإرسال رمز تحقق (OTP) لاستعادة كلمة المرور.'
                : 'Enter your email address to receive a 6-digit OTP to restore your password.')}
            {(mode === 'otp_verify' || mode === 'otp_reset') &&
              (isRtl
                ? `الصق أو أدخل الرمز المكون من 6 أرقام المرسل إلى ${email}`
                : `Paste or enter the 6-digit code sent to ${email}`)}
          </p>
        </div>

        {/* Smooth Sliding Mode Switcher Tabs (Sign In / Create Account — matching CatalogClientView.tsx) */}
        {(mode === 'signin' || mode === 'signup') && (
          <div
            ref={tabTrackRef}
            role="tablist"
            aria-label={isRtl ? 'التبديل بين تسجيل الدخول وإنشاء حساب' : 'Switch between Sign In and Create Account'}
            data-testid="auth-mode-slider-track"
            className="relative grid grid-cols-2 gap-1.5 p-1 mb-6 rounded-2xl bg-surface-secondary border border-border-subtle"
          >
            <div
              data-testid="auth-mode-slider-pill"
              aria-hidden="true"
              style={{
                transform: `translate3d(${sliderMetrics.x}px, ${sliderMetrics.y}px, 0)`,
                width: `${sliderMetrics.width}px`,
                height: `${sliderMetrics.height}px`,
                opacity: sliderMetrics.ready ? 1 : 0,
                transition: sliderMetrics.animate
                  ? 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), width 380ms cubic-bezier(0.22, 1, 0.36, 1), height 380ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'none',
              }}
              className="absolute start-0 top-0 z-10 rounded-xl bg-surface shadow-2xs border border-border-subtle pointer-events-none motion-reduce:transition-none"
            />

            <button
              ref={registerTabButtonRef('signin')}
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              data-testid="auth-tab-signin"
              onClick={() => handleSelectAuthTab('signin')}
              className={`relative z-20 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors duration-300 cursor-pointer ${
                mode === 'signin'
                  ? sliderMetrics.ready
                    ? 'text-content-primary'
                    : 'bg-surface text-content-primary shadow-2xs border border-border-subtle'
                  : 'text-content-secondary hover:text-content-primary'
              }`}
            >
              {isRtl ? 'تسجيل الدخول' : 'Sign In'}
            </button>

            <button
              ref={registerTabButtonRef('signup')}
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              data-testid="auth-tab-signup"
              onClick={() => handleSelectAuthTab('signup')}
              className={`relative z-20 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors duration-300 cursor-pointer ${
                mode === 'signup'
                  ? sliderMetrics.ready
                    ? 'text-content-primary'
                    : 'bg-surface text-content-primary shadow-2xs border border-border-subtle'
                  : 'text-content-secondary hover:text-content-primary'
              }`}
            >
              {isRtl ? 'إنشاء حساب جديد' : 'Create Account'}
            </button>
          </div>
        )}

        {/* Alerts / Error feedback */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex flex-col gap-2 text-sm text-rose-600 dark:text-rose-400">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Info Banner (No Star Icon per Owner requirement) */}
        {infoMessage && (
          <div
            data-testid="auth-info-banner"
            className="mb-6 p-4 rounded-2xl bg-primary/10 border border-primary/20 text-center text-sm font-medium text-primary"
          >
            <span>{infoMessage}</span>
          </div>
        )}

        {isLoggedOut && !isLoggedIn && !infoMessage && !error && (
          <div
            data-testid="auth-logout-alert"
            className="mb-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3 text-sm text-emerald-700 dark:text-emerald-400"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
            <div className="space-y-0.5">
              <p className="font-bold text-sm text-emerald-800 dark:text-emerald-300">
                {isRtl ? 'تم تسجيل الخروج بنجاح' : 'Logged Out Successfully'}
              </p>
              <p className="text-xs text-content-secondary">
                {isRtl
                  ? 'تم إنهاء جلستك بأمان. يمكنك تسجيل الدخول مجدداً في أي وقت.'
                  : 'Your session has been securely closed. You can sign in again anytime.'}
              </p>
            </div>
          </div>
        )}

        {isExpired && !isLoggedIn && !infoMessage && !error && (
          <div
            data-testid="auth-expired-alert"
            className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3 text-sm text-amber-700 dark:text-amber-400"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="space-y-0.5">
              <p className="font-bold text-sm text-amber-800 dark:text-amber-300">
                {isRtl ? 'انتهت صلاحية الجلسة' : 'Session Expired'}
              </p>
              <p className="text-xs text-content-secondary">
                {isRtl
                  ? 'انتهت صلاحية جلستك السابقة لدواعي الأمان. يرجى تسجيل الدخول مجدداً للمتابعة.'
                  : 'Your session expired for security reasons. Please sign in again to continue.'}
              </p>
            </div>
          </div>
        )}

        {/* Animated Content Panel Container ("Ein Content" — matches CatalogClientView.tsx directional transition) */}
        <div
          key={mode}
          data-testid="auth-mode-tab-panel"
          data-slide-direction={tabSlideDirection}
          style={
            tabSlideDirection !== 'none'
              ? ({
                  '--tw-enter-translate-x':
                    tabSlideDirection === 'forward'
                      ? isRtl
                        ? '-28px'
                        : '28px'
                      : isRtl
                      ? '28px'
                      : '-28px',
                  '--tw-duration': '360ms',
                } as React.CSSProperties)
              : undefined
          }
          className={
            tabSlideDirection !== 'none'
              ? 'animate-in fade-in motion-reduce:animate-none'
              : undefined
          }
        >
          {/* MODE 1A: 1-CLICK REMEMBERED ACCOUNT PICKER (WHEN USER LOGGED OUT AFTER "REMEMBER ME") */}
          {showRememberedAccountsView && (
            <div data-testid="remembered-accounts-section" className="space-y-3">
              {rememberedAccounts.map((acc) => {
                const isSigningThis = signingInRememberedEmail === acc.email;
                const displayLabel = acc.displayName || acc.email.split('@')[0];
                const initial = (displayLabel || acc.email || 'U').trim().charAt(0).toUpperCase();

                return (
                  <div
                    key={acc.email}
                    className="group relative flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle hover:border-primary/40 transition-all"
                  >
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleRememberedAccountLogin(acc)}
                      data-testid="remembered-account-card"
                      className="flex-1 flex items-center gap-3.5 text-start cursor-pointer disabled:opacity-60 min-w-0"
                    >
                      {acc.avatarUrl ? (
                        <img
                          src={acc.avatarUrl}
                          alt={displayLabel}
                          className="w-11 h-11 rounded-full object-cover border border-border-subtle shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-primary/15 border border-primary/25 text-primary font-bold text-base flex items-center justify-center shrink-0">
                          {initial}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-content-primary truncate group-hover:text-primary transition-colors">
                          {displayLabel}
                        </p>
                        <p className="text-xs text-content-secondary truncate" dir="ltr">
                          {acc.email}
                        </p>
                        <p className="text-[11px] font-semibold text-primary mt-0.5">
                          {isSigningThis
                            ? isRtl
                              ? 'جارِ تسجيل الدخول...'
                              : 'Signing in...'
                            : isRtl
                            ? 'انقر لتسجيل الدخول مباشرة'
                            : 'Click to sign in immediately'}
                        </p>
                      </div>

                      <div className="shrink-0 text-content-muted group-hover:text-primary transition-colors pe-1">
                        {isSigningThis ? (
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        ) : isRtl ? (
                          <ArrowLeft className="w-4 h-4" />
                        ) : (
                          <ArrowRight className="w-4 h-4" />
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => void removeRememberedAccount(acc.email)}
                      data-testid="remove-remembered-account-btn"
                      aria-label={
                        isRtl
                          ? `إزالة الحساب المحفوظ ${acc.email}`
                          : `Remove remembered account ${acc.email}`
                      }
                      title={isRtl ? 'إزالة الحساب من هذا الجهاز' : 'Remove account from this device'}
                      className="p-2 rounded-xl text-content-muted hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setUseAnotherAccount(true);
                  setError(null);
                }}
                data-testid="use-another-account-btn"
                className="w-full py-3 px-4 rounded-xl bg-surface hover:bg-surface-secondary border border-border-subtle text-xs font-bold text-content-secondary hover:text-content-primary flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-primary" />
                <span>{isRtl ? 'تسجيل الدخول بحساب آخر' : 'Use another account'}</span>
              </button>
            </div>
          )}

          {/* MODE 1B: SIGN IN WITH EMAIL & PASSWORD */}
          {mode === 'signin' && !showRememberedAccountsView && (
            <form onSubmit={handleSignIn} className="space-y-4">
              {rememberedAccounts.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setUseAnotherAccount(false);
                      setError(null);
                    }}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    {isRtl ? 'العودة إلى الحسابات المحفوظة' : 'Back to remembered accounts'}
                  </button>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-content-secondary mb-2">
                  {isRtl ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <div className="relative" dir="ltr">
                  <Mail className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    dir="ltr"
                    className="w-full ps-11 pe-4 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm font-medium transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="auth-password" className="block text-xs font-semibold text-content-secondary">
                    {isRtl ? 'كلمة المرور' : 'Password'}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setTabSlideDirection('forward');
                      setMode('forgot');
                      setError(null);
                      setInfoMessage(null);
                    }}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    {isRtl ? 'نسيت كلمة المرور؟' : 'Forgot Password?'}
                  </button>
                </div>
                <div className="relative" dir="ltr">
                  <Lock className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className="w-full ps-11 pe-11 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm font-medium transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-content-muted hover:text-content-primary cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me Checkbox */}
              <div className="flex items-center justify-between pt-0.5">
                <label
                  htmlFor="auth-remember-me"
                  className="inline-flex items-center gap-2.5 text-xs font-semibold text-content-secondary hover:text-content-primary cursor-pointer select-none"
                >
                  <input
                    id="auth-remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    data-testid="auth-remember-me-checkbox"
                    className="w-4 h-4 rounded border-border-subtle text-primary focus:ring-primary/40 accent-primary cursor-pointer"
                  />
                  <span>{isRtl ? 'تذكرني على هذا الجهاز' : 'Remember me'}</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRtl ? 'جارِ التحقق...' : 'Signing in...'}</span>
                  </>
                ) : (
                  <>
                    <span>{isRtl ? 'تسجيل الدخول' : 'Sign In'}</span>
                    {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                  </>
                )}
              </button>

              {/* Social Divider & Google Identity Services Button */}
              {isGoogleAuthEnabled && (
                <>
                  <div className="relative my-6 text-center">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-border-subtle" />
                    </div>
                    <span className="relative bg-surface px-3 text-xs font-semibold text-content-muted">
                      {isRtl ? 'أو الدخول عبر' : 'OR CONTINUE WITH'}
                    </span>
                  </div>

                  <GoogleIdentityButton
                    redirectUrl={requestedRedirect || undefined}
                    onSuccess={handleGoogleLogin}
                    onError={(err) => setError(err)}
                  />
                </>
              )}

              {/* DEV Mock Data Quick Login (Learner Only — Admin is isolated at /admin/login) */}
              {isDemoLoginEnabled && (
                <div className="mt-5 pt-4 border-t border-border-subtle">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'بيانات تجريبية للمتدرب (Mock Data)' : 'Student Mock Data Autofill'}</span>
                    </div>
                    <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded-md">
                      DEV
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleDevStudentFillAndLogin}
                    disabled={isLoading}
                    data-testid="dev-mock-student-login"
                    className="w-full py-2.5 px-3 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle hover:border-emerald-500/40 text-xs font-semibold text-content-primary flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    <UserCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>
                      {isRtl
                        ? 'تعبئة ودخول متدرب تجريبي (mock_student@example.com)'
                        : 'Autofill & Sign In Demo Student (mock_student@example.com)'}
                    </span>
                  </button>
                </div>
              )}
            </form>
          )}

          {/* MODE 2: CREATE ACCOUNT WITH PASSWORD + OTP */}
          {mode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <label htmlFor="signup-name" className="block text-xs font-semibold text-content-secondary mb-2">
                  {isRtl ? 'الاسم الكامل أو اللقب (اختياري)' : 'Display Name (Optional)'}
                </label>
                <div className="relative">
                  <UserIcon className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                  <input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={isRtl ? 'مثال: أحمد محمد' : 'e.g. Ahmed Mohammed'}
                    className="w-full ps-11 pe-4 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm font-medium transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-semibold text-content-secondary mb-2">
                  {isRtl ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <div className="relative" dir="ltr">
                  <Mail className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    dir="ltr"
                    className="w-full ps-11 pe-4 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm font-medium transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-xs font-semibold text-content-secondary mb-2">
                  {isRtl ? 'إنشاء كلمة المرور (8 أحرف على الأقل)' : 'Create Password (Min 8 characters)'}
                </label>
                <div className="relative" dir="ltr">
                  <Lock className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className="w-full ps-11 pe-11 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm font-medium transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-content-muted hover:text-content-primary cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="signup-password-confirm" className="block text-xs font-semibold text-content-secondary mb-2">
                  {isRtl ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                </label>
                <div className="relative" dir="ltr">
                  <Lock className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                  <input
                    id="signup-password-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={passwordConfirmation}
                    onChange={(e) => setPasswordConfirmation(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className="w-full ps-11 pe-11 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm font-medium transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-content-muted hover:text-content-primary cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRtl ? 'جارِ إرسال رمز التحقق...' : 'Sending verification code...'}</span>
                  </>
                ) : (
                  <>
                    <span>{isRtl ? 'متابعة وتأكيد البريد الإلكتروني' : 'Continue & Verify Email'}</span>
                    {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                  </>
                )}
              </button>
            </form>
          )}

          {/* MODE 3: FORGOT / RESTORE PASSWORD (EMAIL STEP) */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotPasswordRequest} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-xs font-semibold text-content-secondary mb-2">
                  {isRtl ? 'البريد الإلكتروني المرتبط بحسابك' : 'Account Email Address'}
                </label>
                <div className="relative" dir="ltr">
                  <Mail className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    dir="ltr"
                    className="w-full ps-11 pe-4 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm font-medium transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRtl ? 'جارِ الإرسال...' : 'Sending OTP...'}</span>
                  </>
                ) : (
                  <>
                    <span>{isRtl ? 'إرسال رمز استعادة كلمة المرور' : 'Send Recovery OTP Code'}</span>
                    {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                  </>
                )}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setTabSlideDirection('backward');
                    setMode('signin');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className="text-xs font-semibold text-content-secondary hover:text-content-primary cursor-pointer"
                >
                  {isRtl ? 'العودة إلى تسجيل الدخول' : 'Back to Sign In'}
                </button>
              </div>
            </form>
          )}

          {/* MODE 4: 6-DIGIT OTP VERIFICATION (FOR SIGNUP OR FIRST-TIME PASSWORD ACTIVATION) */}
          {mode === 'otp_verify' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-2.5">
                <label htmlFor="auth-code" className="block text-xs font-semibold text-content-secondary text-center">
                  {isRtl ? 'رمز التحقق (6 أرقام — يدعم اللصق المباشر)' : '6-Digit Verification Code (Supports Paste)'}
                </label>
                <div className="flex justify-center" dir="ltr">
                  <InputOTP
                    id="auth-code"
                    maxLength={6}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    autoFocus
                    value={code}
                    onChange={(val) => setCode(val.replace(/\D/g, ''))}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                    </InputOTPGroup>
                    <InputOTPSeparator />
                    <InputOTPGroup>
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || code.trim().length !== 6}
                className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRtl ? 'جارِ التحقق...' : 'Verifying...'}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>{isRtl ? 'تأكيد الرمز وتفعيل الحساب' : 'Confirm Code & Activate'}</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setTabSlideDirection('backward');
                    setMode('signin');
                    setCode('');
                    setError(null);
                  }}
                  className="text-content-secondary hover:text-content-primary transition-colors cursor-pointer"
                >
                  {isRtl ? 'تعديل البريد الإلكتروني' : 'Change Email'}
                </button>

                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isLoading}
                  className="text-primary hover:underline font-semibold cursor-pointer disabled:opacity-50"
                >
                  {isRtl ? 'إعادة إرسال الرمز' : 'Resend Code'}
                </button>
              </div>
            </form>
          )}

          {/* MODE 5: RESTORE PASSWORD WITH 6-DIGIT OTP + NEW PASSWORD */}
          {mode === 'otp_reset' && (
            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div className="space-y-2.5">
                <label htmlFor="reset-code" className="block text-xs font-semibold text-content-secondary text-center">
                  {isRtl ? 'رمز الاستعادة المرسل للبريد (6 أرقام — يدعم اللصق)' : '6-Digit Recovery Code (Supports Paste)'}
                </label>
                <div className="flex justify-center" dir="ltr">
                  <InputOTP
                    id="reset-code"
                    maxLength={6}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    autoFocus
                    value={code}
                    onChange={(val) => setCode(val.replace(/\D/g, ''))}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                    </InputOTPGroup>
                    <InputOTPSeparator />
                    <InputOTPGroup>
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>

              <div>
                <label htmlFor="reset-password" className="block text-xs font-semibold text-content-secondary mb-2">
                  {isRtl ? 'كلمة المرور الجديدة (8 أحرف على الأقل)' : 'New Password (Min 8 characters)'}
                </label>
                <div className="relative" dir="ltr">
                  <Lock className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                  <input
                    id="reset-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className="w-full ps-11 pe-11 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm font-medium transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-content-muted hover:text-content-primary cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reset-password-confirm" className="block text-xs font-semibold text-content-secondary mb-2">
                  {isRtl ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}
                </label>
                <div className="relative" dir="ltr">
                  <Lock className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                  <input
                    id="reset-password-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={passwordConfirmation}
                    onChange={(e) => setPasswordConfirmation(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className="w-full ps-11 pe-11 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-sm font-medium transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-content-muted hover:text-content-primary cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || code.trim().length !== 6}
                className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRtl ? 'جارِ حفظ كلمة المرور...' : 'Saving password...'}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>{isRtl ? 'حفظ كلمة المرور والدخول' : 'Save New Password & Sign In'}</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setTabSlideDirection('backward');
                    setMode('signin');
                    setCode('');
                    setError(null);
                  }}
                  className="text-content-secondary hover:text-content-primary transition-colors cursor-pointer"
                >
                  {isRtl ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}
                </button>

                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isLoading}
                  className="text-primary hover:underline font-semibold cursor-pointer disabled:opacity-50"
                >
                  {isRtl ? 'إعادة إرسال الرمز' : 'Resend Code'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Developer Attribution at bottom of login dialog */}
        <div className="w-full border-t border-border-subtle mt-8 pt-6">
          <DeveloperAttribution logoSize={56} />
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
