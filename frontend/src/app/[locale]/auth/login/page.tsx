'use client';

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { useLocale } from 'next-intl';
import { useAuth, RememberedAccount, AdminChallengeQuestion, VerifyOtpResult } from '@/hooks/useAuth';
import { apiClient, ApiError } from '@/lib/api-client';
import { fetchAdminCapabilities } from '@/lib/admin/access';
import { isRegisteredAdminDevice, markAsAdminDevice } from '@/lib/admin/device';
import { resolvePostLoginDestination } from '@/lib/auth-redirect';
import { getUserErrorMessage } from '@/lib/user-error';
import { AppImage } from '@/components/ui/AppImage';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User as UserIcon,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  HelpCircle,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  PlusCircle,
} from 'lucide-react';
import {
  FieldError,
  fieldInputClass,
  scrollToFieldError,
  extractApiFieldErrors,
  extractSecurityQuestionFieldErrors,
} from '@/components/ui/field-error';
import GoogleIdentityButton from '@/components/auth/GoogleIdentityButton';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from '@/components/ui/input-otp';

type AuthMode =
  | 'signin'
  | 'signup'
  | 'forgot'
  | 'otp_verify'
  | 'otp_reset'
  | 'admin_questions'
  | 'admin_setup_questions';

function getOrCreateDeviceFingerprint(): string {
  if (typeof window === 'undefined') return 'server-render';
  const key = 'knzin_admin_device_fingerprint';
  let fp = localStorage.getItem(key);
  if (!fp) {
    fp =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `adm_dev_${crypto.randomUUID()}`
        : `adm_dev_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(key, fp);
  }
  return fp;
}

function LoginContent() {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRedirect = searchParams.get('redirect');
  const isLoggedOut = searchParams.get('logged_out') === '1';
  const isExpired = searchParams.get('expired') === '1';
  const isLearnerOverride = searchParams.get('mode') === 'learner';

  // Route registered Admin Devices directly to /admin/login unless explicitly using Learner Sign-In (?mode=learner)
  useEffect(() => {
    if (isLearnerOverride) return;
    if (typeof window !== 'undefined' && window.location.hash.includes('id_token=')) return;
    if (isRegisteredAdminDevice() || searchParams.get('admin_challenge')) {
      const query = typeof window !== 'undefined' ? window.location.search : '';
      window.location.replace(`/${locale}/admin/login${query}`);
    }
  }, [isLearnerOverride, locale, searchParams]);

  const {
    isLoggedIn,
    rememberedAccounts,
    login,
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
  const [adminChallengeToken, setAdminChallengeToken] = useState('');
  const [adminQuestions, setAdminQuestions] = useState<AdminChallengeQuestion[]>([
    { index: 1, question_text: 'ما هو الاسم الرمزي لمشروع كنزين؟ (What is the KNZiN project codename?)' },
    { index: 2, question_text: 'ما هي مدينة التأسيس الإدارية؟ (What is the administrative founding city?)' },
    { index: 3, question_text: 'ما هو رقم المفتاح الأمني للمشرف؟ (What is the admin security pin?)' },
  ]);
  const [adminAnswers, setAdminAnswers] = useState<Record<number, string>>({
    1: '',
    2: '',
    3: '',
  });
  const [, setAdminDevCode] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setError(null);
  };

  const activateAdminChallenge = useCallback(
    (challenge: {
      step?: 'security_questions' | 'setup_security_questions';
      challenge_token?: string;
      email?: string;
      dev_code?: string | null;
      questions?: AdminChallengeQuestion[];
      default_questions?: AdminChallengeQuestion[];
    }) => {
      const cToken = challenge.challenge_token || '';
      if (!cToken) return;

      setAdminChallengeToken(cToken);
      if (challenge.email) {
        setEmail(challenge.email);
      }
      markAsAdminDevice({
        adminEmail: challenge.email || email || null,
      });
      setAdminAnswers({ 1: '', 2: '', 3: '' });
      setCode(challenge.dev_code || '');
      setAdminDevCode(challenge.dev_code ?? null);
      setError(null);
      setFieldErrors({});

      if (challenge.step === 'setup_security_questions') {
        const defaults =
          challenge.default_questions && challenge.default_questions.length === 3
            ? challenge.default_questions
            : [
                { index: 1, question_text: 'ما هو الاسم الرمزي لمشروع كنزين؟ (What is the KNZiN project codename?)' },
                { index: 2, question_text: 'ما هي مدينة التأسيس الإدارية؟ (What is the administrative founding city?)' },
                { index: 3, question_text: 'ما هو رقم المفتاح الأمني للمشرف؟ (What is the admin security pin?)' },
              ];
        setAdminQuestions(defaults);
        setMode('admin_setup_questions');
        setInfoMessage(
          isRtl
            ? `تم إرسال رمز التأكيد (6 أرقام) إلى بريد المشرف (${challenge.email || email}). يرجى إدخال الرمز وتخصيص أو تأكيد الأسئلة الأمنية الثلاثة وإجاباتها السرية.`
            : `A 6-digit confirmation code was sent to (${challenge.email || email}). Enter the code and customize or confirm your 3 Admin Security Questions and secret answers.`
        );
      } else {
        setAdminQuestions(challenge.questions ?? challenge.default_questions ?? []);
        setMode('admin_questions');
        setInfoMessage(
          isRtl
            ? 'تم التحقق من حساب المشرف. يرجى الإجابة على الأسئلة الأمنية الثلاثة للمتابعة إلى الصفحة الرئيسية.'
            : 'Admin account verified. Please answer your 3 security questions to continue to the main page.'
        );
      }
    },
    [email, isRtl]
  );

  // Hydrate Admin Security Questions challenge if redirected from /api/v1/auth/google/callback
  useEffect(() => {
    const challengeFromUrl = searchParams.get('admin_challenge');
    if (!challengeFromUrl) return;

    const stepParam = searchParams.get('step') as 'security_questions' | 'setup_security_questions' | null;
    const emailParam = searchParams.get('email') || '';
    const devCodeParam = searchParams.get('dev_code');
    const questionsB64 = searchParams.get('questions_b64');
    let parsedQuestions: AdminChallengeQuestion[] | undefined;

    if (questionsB64) {
      try {
        const decoded = JSON.parse(atob(questionsB64));
        if (Array.isArray(decoded) && decoded.length > 0) {
          parsedQuestions = decoded;
        }
      } catch {
        // ignore malformed query param
      }
    }

    activateAdminChallenge({
      step: stepParam || 'setup_security_questions',
      challenge_token: challengeFromUrl,
      email: emailParam,
      dev_code: devCodeParam,
      questions: parsedQuestions,
      default_questions: parsedQuestions,
    });
  }, [activateAdminChallenge, searchParams]);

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
      setFieldErrors({});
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

  const isGoogleAuthEnabled =
    process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH !== 'false' ||
    process.env.NODE_ENV !== 'production';
  const [isGoogleAvailable, setIsGoogleAvailable] = useState(true);

  const handleApiError = (
    err: unknown,
    fallbackAr: string,
    fallbackEn: string,
    fallbackField = 'email',
    fallbackInputId?: string
  ) => {
    let resolvedMsg = isRtl ? fallbackAr : fallbackEn;
    let targetField = fallbackField;

    if (err instanceof ApiError) {
      if (err.code === 'AUTH_ADMIN_PORTAL_REQUIRED') {
        markAsAdminDevice({ adminEmail: email || null });
        if (typeof window !== 'undefined') {
          window.location.replace(`/${locale}/admin/login`);
        }
        return;
      }
      if (err.code === 'AUTH_ACCOUNT_EXISTS') {
        resolvedMsg = isRtl
          ? 'هذا البريد الإلكتروني مسجل بحساب مسبقاً. يرجى تسجيل الدخول بكلمة المرور الخاصة بك.'
          : 'An account with this email already exists. Please sign in with your password.';
        targetField = 'signup_email';
        setFieldErrors({ [targetField]: resolvedMsg });
        scrollToFieldError('signup-email');
        return;
      }
      if (err.code === 'AUTH_REMEMBER_TOKEN_EXPIRED' || err.code === 'AUTH_REMEMBER_TOKEN_INVALID') {
        resolvedMsg = isRtl
          ? 'انتهت صلاحية الدخول السريع لهذا الحساب. يرجى إدخال كلمة المرور للمتابعة.'
          : 'Quick sign-in for this account has expired. Please enter your password to continue.';
        targetField = 'signin_password';
        setFieldErrors({ [targetField]: resolvedMsg });
        scrollToFieldError('auth-password');
        return;
      }
      resolvedMsg = getUserErrorMessage(err, locale, fallbackAr, fallbackEn, 'auth');
    } else {
      resolvedMsg = getUserErrorMessage(
        err,
        locale,
        'تعذّر الاتصال بالمنصة حالياً. يرجى التحقق من الإنترنت والمحاولة مرة أخرى.',
        'Unable to connect right now. Please check your internet connection and try again.',
        'auth'
      );
    }

    const { fieldErrors: apiErrors } = extractApiFieldErrors(err, targetField, resolvedMsg);
    setFieldErrors(apiErrors);
    scrollToFieldError(fallbackInputId);
  };

  // 1-Click Sign In via Remembered Account Card
  const handleRememberedAccountLogin = async (account: RememberedAccount) => {
    setSigningInRememberedEmail(account.email);
    setIsLoading(true);
    setError(null);
    setFieldErrors({});
    setInfoMessage(null);

    try {
      const res = await loginWithRememberedAccount(account.email);
      if (res?.requires_admin_questions) {
        activateAdminChallenge(res);
      }
    } catch (err) {
      setEmail(account.email);
      setUseAnotherAccount(true);
      handleApiError(
        err,
        'انتهت صلاحية الدخول السريع لهذا الحساب. يرجى إدخال كلمة المرور للمتابعة.',
        'Quick sign-in for this account has expired. Please enter your password to continue.',
        'signin_password',
        'auth-password'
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

    const nextErrors: Record<string, string> = {};
    if (!targetEmail || !targetEmail.includes('@') || !targetEmail.includes('.')) {
      nextErrors.signin_email = isRtl
        ? 'يرجى إدخال عنوان بريد إلكتروني صالح (مثال: name@example.com).'
        : 'Please enter a valid email address (e.g. name@example.com).';
    }

    if (password.length < 6) {
      nextErrors.signin_password = isRtl
        ? 'يرجى إدخال كلمة المرور الخاصة بك (6 أحرف على الأقل).'
        : 'Please enter your password (at least 6 characters).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      scrollToFieldError(nextErrors.signin_email ? 'auth-email' : 'auth-password');
      return;
    }

    setIsLoading(true);
    setError(null);
    setFieldErrors({});
    setInfoMessage(null);

    try {
      const res = await loginWithPassword(targetEmail, password, rememberMe);
      if (res.requires_admin_questions) {
        activateAdminChallenge(res);
        return;
      }
      if (res.requires_otp) {
        setEmail(targetEmail);
        setCode(res.dev_code || '');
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
        'Invalid email or password.',
        'signin_password',
        'auth-password'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Mode 2: Create Account with Email + Password -> OTP Verification
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = email.trim().toLowerCase();

    const nextErrors: Record<string, string> = {};
    let firstInputId: string | undefined;

    if (!targetEmail || !targetEmail.includes('@') || !targetEmail.includes('.')) {
      nextErrors.signup_email = isRtl
        ? 'يرجى إدخال عنوان بريد إلكتروني صالح لتأكيد الحساب.'
        : 'Please enter a valid email address to verify your account.';
      firstInputId = 'signup-email';
    }

    if (password.length < 8) {
      nextErrors.signup_password = isRtl
        ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.'
        : 'Password must be at least 8 characters long.';
      if (!firstInputId) firstInputId = 'signup-password';
    }

    if (!passwordConfirmation || password !== passwordConfirmation) {
      nextErrors.signup_password_confirmation = isRtl
        ? 'تأكيد كلمة المرور غير مطابق لكلمة المرور.'
        : 'Password confirmation does not match.';
      if (!firstInputId) firstInputId = 'signup-password-confirm';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      scrollToFieldError(firstInputId);
      return;
    }

    setIsLoading(true);
    setError(null);
    setFieldErrors({});
    setInfoMessage(null);

    try {
      const res = await registerWithPassword(
        targetEmail,
        password,
        passwordConfirmation,
        displayName
      );
      setEmail(targetEmail);
      setCode(res?.dev_code || '');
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
        'Could not create account. Please check your details and try again.',
        'signup_email',
        'signup-email'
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
      setFieldErrors({
        otp_code: isRtl
          ? 'رمز التحقق يجب أن يتكون من 6 أرقام.'
          : 'Verification code must be 6 digits.',
      });
      scrollToFieldError('auth-code');
      return;
    }

    setIsLoading(true);
    setError(null);
    setFieldErrors({});

    try {
      await verifyOtp(email, cleanCode, password || undefined, rememberMe);
    } catch (err) {
      handleApiError(
        err,
        'رمز التحقق غير صحيح أو انتهت صلاحيته.',
        'Invalid or expired verification code.',
        'otp_code',
        'auth-code'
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
      setFieldErrors({
        forgot_email: isRtl
          ? 'يرجى إدخال عنوان بريد إلكتروني صالح لإرسال رمز الاستعادة.'
          : 'Please enter a valid email address to receive the recovery code.',
      });
      scrollToFieldError('forgot-email');
      return;
    }

    setIsLoading(true);
    setError(null);
    setFieldErrors({});
    setInfoMessage(null);

    try {
      const res = await requestPasswordReset(targetEmail);
      setEmail(targetEmail);
      setCode(res?.dev_code || '');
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
        'Failed to send password recovery code.',
        'forgot_email',
        'forgot-email'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Mode 3b: Complete Password Reset with 6-digit OTP + New Password
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();

    const nextErrors: Record<string, string> = {};
    let firstInputId: string | undefined;

    if (cleanCode.length !== 6) {
      nextErrors.reset_code = isRtl
        ? 'رمز الاستعادة يجب أن يتكون من 6 أرقام.'
        : 'Recovery verification code must be 6 digits.';
      firstInputId = 'reset-code';
    }

    if (password.length < 8) {
      nextErrors.reset_password = isRtl
        ? 'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.'
        : 'New password must be at least 8 characters long.';
      if (!firstInputId) firstInputId = 'reset-password';
    }

    if (!passwordConfirmation || password !== passwordConfirmation) {
      nextErrors.reset_password_confirmation = isRtl
        ? 'تأكيد كلمة المرور غير مطابق لكلمة المرور الجديدة.'
        : 'Password confirmation does not match.';
      if (!firstInputId) firstInputId = 'reset-password-confirm';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      scrollToFieldError(firstInputId);
      return;
    }

    setIsLoading(true);
    setError(null);
    setFieldErrors({});

    try {
      await resetPasswordWithOtp(email, cleanCode, password, passwordConfirmation);
    } catch (err) {
      handleApiError(
        err,
        'تعذر إعادة تعيين كلمة المرور. يرجى التأكد من صحة الرمز.',
        'Failed to reset password. Please check your verification code.',
        'reset_code',
        'reset-code'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setIsLoading(true);
    setError(null);
    setFieldErrors({});
    try {
      if (mode === 'otp_reset') {
        const res = await requestPasswordReset(email);
        if (res?.dev_code) setCode(res.dev_code);
      } else {
        const res = await sendOtp(email, password || undefined);
        if (res?.dev_code) setCode(res.dev_code);
      }
      setInfoMessage(
        isRtl
          ? `تم إعادة إرسال رمز التحقق إلى ${email}`
          : `Verification code resent to ${email}`
      );
    } catch (err) {
      handleApiError(
        err,
        'فشل إعادة إرسال الرمز.',
        'Failed to resend code.',
        mode === 'otp_reset' ? 'reset_code' : 'otp_code',
        mode === 'otp_reset' ? 'reset-code' : 'auth-code'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = (res?: VerifyOtpResult) => {
    if (res?.requires_admin_questions) {
      activateAdminChallenge(res);
      return;
    }
    void goToDestination();
  };

  const handleRequestAdminQuestionsResetOtp = async () => {
    if (!adminChallengeToken) return;
    setIsLoading(true);
    setError(null);
    setFieldErrors({});
    setInfoMessage(null);

    try {
      const res = await apiClient<{
        step: 'setup_security_questions';
        challenge_token: string;
        email: string;
        message?: string;
        dev_code?: string | null;
        default_questions?: AdminChallengeQuestion[];
      }>('/admin/auth/questions/send-reset-otp', {
        method: 'POST',
        body: JSON.stringify({
          challenge_token: adminChallengeToken,
        }),
      });

      setAdminChallengeToken(res.challenge_token || adminChallengeToken);
      if (res.default_questions && res.default_questions.length === 3) {
        setAdminQuestions(res.default_questions);
      }
      setAdminAnswers({ 1: '', 2: '', 3: '' });
      setCode(res.dev_code || '');
      setAdminDevCode(res.dev_code ?? null);
      setMode('admin_setup_questions');
      setInfoMessage(
        res.message ||
          (isRtl
            ? `تم إرسال رمز التأكيد المكون من 6 أرقام إلى ${res.email || email} لإعادة تعيين الأسئلة الأمنية.`
            : `A 6-digit confirmation code was sent to ${res.email || email} to remake your security questions.`)
      );
    } catch (err) {
      handleApiError(
        err,
        'تعذر إرسال رمز إعادة تعيين الأسئلة الأمنية.',
        'Failed to send security questions reset code.',
        'admin_answer_1',
        'auth-admin-ans-1'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyAdminQuestions = async (e: React.FormEvent) => {
    e.preventDefault();

    const a1 = (adminAnswers[1] ?? '').trim();
    const a2 = (adminAnswers[2] ?? '').trim();
    const a3 = (adminAnswers[3] ?? '').trim();
    const q1 = (adminQuestions[0]?.question_text ?? '').trim();
    const q2 = (adminQuestions[1]?.question_text ?? '').trim();
    const q3 = (adminQuestions[2]?.question_text ?? '').trim();

    const nextErrors: Record<string, string> = {};
    let firstErroredInputId: string | undefined;

    if (mode === 'admin_setup_questions' && code.trim().length !== 6) {
      nextErrors.admin_otp_code = isRtl
        ? 'يرجى إدخال رمز التأكيد المكون من 6 أرقام المرسل إلى بريدك الإلكتروني.'
        : 'Please enter the 6-digit confirmation code sent to your email.';
      firstErroredInputId = 'auth-admin-setup-otp';
    }

    for (const idx of [1, 2, 3]) {
      if (mode === 'admin_setup_questions') {
        const qText = (adminQuestions[idx - 1]?.question_text ?? '').trim();
        if (!qText) {
          nextErrors[`admin_question_${idx}`] = isRtl
            ? `يرجى كتابة نص السؤال الأمني (${idx}).`
            : `Please enter the text for security question #${idx}.`;
          if (!firstErroredInputId) firstErroredInputId = `auth-admin-qtext-${idx}`;
        }
      }
      const ans = (adminAnswers[idx] ?? '').trim();
      if (!ans) {
        nextErrors[`admin_answer_${idx}`] = isRtl
          ? `يرجى إدخال الإجابة السرية للسؤال الأمني (${idx}).`
          : `Please enter the secret answer for security question #${idx}.`;
        if (!firstErroredInputId) firstErroredInputId = `auth-admin-ans-${idx}`;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      scrollToFieldError(firstErroredInputId);
      return;
    }

    setIsLoading(true);
    setError(null);
    setFieldErrors({});

    try {
      const deviceFp = getOrCreateDeviceFingerprint();
      const payload: Record<string, unknown> = {
        challenge_token: adminChallengeToken,
        device_fingerprint: deviceFp,
        answers: [
          { index: 1, answer: a1, question_text: q1 },
          { index: 2, answer: a2, question_text: q2 },
          { index: 3, answer: a3, question_text: q3 },
        ],
      };

      if (mode === 'admin_setup_questions') {
        payload.otp_code = code.trim();
        payload.questions = {
          1: q1,
          2: q2,
          3: q3,
        };
      }

      const res = await apiClient<{
        token: string;
        user: any;
      }>('/admin/auth/verify-questions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.token && res.user) {
        login(res.token, res.user);
        void goToDestination();
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : '';
      const isOtpErr =
        mode === 'admin_setup_questions' &&
        (errMsg.includes('رمز') ||
          errMsg.toLowerCase().includes('code') ||
          errMsg.toLowerCase().includes('otp') ||
          (err instanceof ApiError && Boolean(err.errors?.otp_code || err.errors?.code)));
      if (isOtpErr) {
        handleApiError(
          err,
          'إجابات الأسئلة الأمنية غير صحيحة أو انتهت صلاحية الرمز.',
          'Security question answers are incorrect or code expired.',
          'admin_otp_code',
          'auth-admin-setup-otp'
        );
      } else {
        const resolvedMsg = getUserErrorMessage(
          err,
          locale,
          'إجابات الأسئلة الأمنية غير صحيحة.',
          'Security question answers are incorrect.',
          'auth'
        );
        const { fieldErrors: qFieldErrors, firstInputId } = extractSecurityQuestionFieldErrors(
          err,
          resolvedMsg,
          'admin_answer_',
          'auth-admin-ans-',
          'admin_question_',
          'auth-admin-qtext-'
        );
        setFieldErrors(qFieldErrors);
        scrollToFieldError(firstInputId);
      }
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
      <div className="w-full max-w-md bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-sm overflow-hidden">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-content-primary transition-all duration-300">
            {mode === 'signin' && (isRtl ? 'تسجيل الدخول إلى حسابك' : 'Sign In to Your Account')}
            {mode === 'signup' && (isRtl ? 'إنشاء حساب جديد' : 'Create a New Account')}
            {mode === 'forgot' && (isRtl ? 'استعادة كلمة المرور' : 'Restore Your Password')}
            {mode === 'otp_verify' && (isRtl ? 'تأكيد البريد الإلكتروني' : 'Verify Your Email')}
            {mode === 'otp_reset' && (isRtl ? 'تعيين كلمة مرور جديدة' : 'Set a New Password')}
            {mode === 'admin_questions' && (isRtl ? 'التحقق الأمني للمشرف (3 أسئلة)' : 'Admin Security Questions Challenge')}
            {mode === 'admin_setup_questions' && (isRtl ? 'إعداد / إعادة تعيين الأسئلة الأمنية للمشرف' : 'Set Up / Remake Admin Security Questions')}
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
            {mode === 'admin_questions' &&
              (isRtl
                ? 'أجب على الأسئلة الأمنية الثلاثة الخاصة بحسابك الإداري للمتابعة إلى الصفحة الرئيسية.'
                : 'Answer all 3 security questions for your admin account to continue to the main page.')}
            {mode === 'admin_setup_questions' &&
              (isRtl
                ? `أدخل رمز التأكيد (6 أرقام) المرسل إلى ${email} وحدد الأسئلة الأمنية الثلاثة وإجاباتها السرية.`
                : `Enter the 6-digit code sent to ${email} and set your 3 security questions and secret answers.`)}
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
          {/* Primary Google Identity Services Button First (Sign In & Sign Up) */}
          {isGoogleAuthEnabled && (mode === 'signin' || mode === 'signup') && (
            <div className={isGoogleAvailable ? 'pb-1' : 'hidden'}>
              <GoogleIdentityButton
                redirectUrl={requestedRedirect || undefined}
                onSuccess={handleGoogleLogin}
                onAdminChallenge={(challenge) => activateAdminChallenge(challenge)}
                onError={(err) => setError(err)}
                onAvailabilityChange={setIsGoogleAvailable}
              />

              {isGoogleAvailable && (
                <div className="relative my-5 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border-subtle" />
                  </div>
                  <span className="relative bg-surface px-3 text-xs font-semibold text-content-muted">
                    {showRememberedAccountsView
                      ? isRtl
                        ? 'أو اختر حساباً محفوظاً'
                        : 'OR USE A SAVED ACCOUNT'
                      : mode === 'signup'
                      ? isRtl
                        ? 'أو التسجيل بالبريد الإلكتروني'
                        : 'OR SIGN UP WITH EMAIL'
                      : isRtl
                      ? 'أو الدخول بالبريد الإلكتروني'
                      : 'OR CONTINUE WITH EMAIL'}
                  </span>
                </div>
              )}
            </div>
          )}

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
                        <AppImage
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
            <form onSubmit={handleSignIn} noValidate className="space-y-4">
              {rememberedAccounts.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setUseAnotherAccount(false);
                      setError(null);
                      setFieldErrors({});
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
                    aria-invalid={Boolean(fieldErrors.signin_email || fieldErrors.email)}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('signin_email');
                      clearFieldError('email');
                    }}
                    placeholder="name@example.com"
                    dir="ltr"
                    className={`w-full ps-11 pe-4 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.signin_email || fieldErrors.email)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
                  />
                </div>
                <FieldError
                  id="auth-email-error"
                  message={fieldErrors.signin_email || fieldErrors.email}
                />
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
                      setFieldErrors({});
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
                    aria-invalid={Boolean(fieldErrors.signin_password || fieldErrors.password)}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('signin_password');
                      clearFieldError('password');
                    }}
                    placeholder="••••••••"
                    dir="ltr"
                    className={`w-full ps-11 pe-11 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.signin_password || fieldErrors.password)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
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
                <FieldError
                  id="auth-password-error"
                  message={fieldErrors.signin_password || fieldErrors.password}
                />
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
            </form>
          )}

          {/* MODE 2: CREATE ACCOUNT WITH PASSWORD + OTP */}
          {mode === 'signup' && (
            <form onSubmit={handleSignUp} noValidate className="space-y-4">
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
                    aria-invalid={Boolean(fieldErrors.display_name)}
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      clearFieldError('display_name');
                    }}
                    placeholder={isRtl ? 'مثال: أحمد محمد' : 'e.g. Ahmed Mohammed'}
                    className={`w-full ps-11 pe-4 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.display_name)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
                  />
                </div>
                <FieldError id="signup-name-error" message={fieldErrors.display_name} />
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
                    aria-invalid={Boolean(fieldErrors.signup_email || fieldErrors.email)}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('signup_email');
                      clearFieldError('email');
                    }}
                    placeholder="name@example.com"
                    dir="ltr"
                    className={`w-full ps-11 pe-4 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.signup_email || fieldErrors.email)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
                  />
                </div>
                <FieldError
                  id="signup-email-error"
                  message={fieldErrors.signup_email || fieldErrors.email}
                />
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
                    aria-invalid={Boolean(fieldErrors.signup_password || fieldErrors.password)}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('signup_password');
                      clearFieldError('password');
                    }}
                    placeholder="••••••••"
                    dir="ltr"
                    className={`w-full ps-11 pe-11 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.signup_password || fieldErrors.password)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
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
                <FieldError
                  id="signup-password-error"
                  message={fieldErrors.signup_password || fieldErrors.password}
                />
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
                    aria-invalid={Boolean(
                      fieldErrors.signup_password_confirmation || fieldErrors.password_confirmation
                    )}
                    value={passwordConfirmation}
                    onChange={(e) => {
                      setPasswordConfirmation(e.target.value);
                      clearFieldError('signup_password_confirmation');
                      clearFieldError('password_confirmation');
                    }}
                    placeholder="••••••••"
                    dir="ltr"
                    className={`w-full ps-11 pe-11 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.signup_password_confirmation || fieldErrors.password_confirmation)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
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
                <FieldError
                  id="signup-password-confirm-error"
                  message={
                    fieldErrors.signup_password_confirmation || fieldErrors.password_confirmation
                  }
                />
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
            <form onSubmit={handleForgotPasswordRequest} noValidate className="space-y-4">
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
                    aria-invalid={Boolean(fieldErrors.forgot_email || fieldErrors.email)}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('forgot_email');
                      clearFieldError('email');
                    }}
                    placeholder="name@example.com"
                    dir="ltr"
                    className={`w-full ps-11 pe-4 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.forgot_email || fieldErrors.email)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
                  />
                </div>
                <FieldError
                  id="forgot-email-error"
                  message={fieldErrors.forgot_email || fieldErrors.email}
                />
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
                    setFieldErrors({});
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
            <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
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
                    aria-invalid={Boolean(fieldErrors.otp_code || fieldErrors.code)}
                    value={code}
                    onChange={(val) => {
                      setCode(val.replace(/\D/g, ''));
                      clearFieldError('otp_code');
                      clearFieldError('code');
                    }}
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
                <FieldError
                  id="auth-code-error"
                  message={fieldErrors.otp_code || fieldErrors.code}
                  className="justify-center text-center"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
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
                    setFieldErrors({});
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
            <form onSubmit={handleResetPasswordSubmit} noValidate className="space-y-4">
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
                    aria-invalid={Boolean(fieldErrors.reset_code || fieldErrors.code)}
                    value={code}
                    onChange={(val) => {
                      setCode(val.replace(/\D/g, ''));
                      clearFieldError('reset_code');
                      clearFieldError('code');
                    }}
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
                <FieldError
                  id="reset-code-error"
                  message={fieldErrors.reset_code || fieldErrors.code}
                  className="justify-center text-center"
                />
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
                    aria-invalid={Boolean(fieldErrors.reset_password || fieldErrors.password)}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('reset_password');
                      clearFieldError('password');
                    }}
                    placeholder="••••••••"
                    dir="ltr"
                    className={`w-full ps-11 pe-11 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.reset_password || fieldErrors.password)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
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
                <FieldError
                  id="reset-password-error"
                  message={fieldErrors.reset_password || fieldErrors.password}
                />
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
                    aria-invalid={Boolean(
                      fieldErrors.reset_password_confirmation || fieldErrors.password_confirmation
                    )}
                    value={passwordConfirmation}
                    onChange={(e) => {
                      setPasswordConfirmation(e.target.value);
                      clearFieldError('reset_password_confirmation');
                      clearFieldError('password_confirmation');
                    }}
                    placeholder="••••••••"
                    dir="ltr"
                    className={`w-full ps-11 pe-11 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.reset_password_confirmation || fieldErrors.password_confirmation)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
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
                <FieldError
                  id="reset-password-confirm-error"
                  message={
                    fieldErrors.reset_password_confirmation || fieldErrors.password_confirmation
                  }
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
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
                    setFieldErrors({});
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

          {/* MODE 6: ADMIN 3 SECURITY QUESTIONS CHALLENGE (OR FIRST-TIME SETUP / REMAKE VIA EMAIL OTP) */}
          {(mode === 'admin_questions' || mode === 'admin_setup_questions') && (
            <form
              onSubmit={handleVerifyAdminQuestions}
              noValidate
              data-testid="auth-admin-questions-form"
              className="space-y-4"
            >
              {mode === 'admin_setup_questions' && (
                <div className="space-y-2.5 pb-3 border-b border-border-subtle">
                  <label
                    htmlFor="auth-admin-setup-otp"
                    className="block text-xs font-semibold text-content-secondary text-center"
                  >
                    {isRtl
                      ? 'رمز التأكيد المرسل للبريد الإلكتروني (6 أرقام — يدعم اللصق)'
                      : '6-Digit Email Confirmation Code (Supports Paste)'}
                  </label>
                  <div className="flex justify-center" dir="ltr">
                    <InputOTP
                      id="auth-admin-setup-otp"
                      maxLength={6}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="one-time-code"
                      aria-invalid={Boolean(fieldErrors.admin_otp_code || fieldErrors.otp_code)}
                      value={code}
                      onChange={(val) => {
                        setCode(val.replace(/\D/g, ''));
                        clearFieldError('admin_otp_code');
                        clearFieldError('otp_code');
                      }}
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
                  <FieldError
                    id="auth-admin-setup-otp-error"
                    message={fieldErrors.admin_otp_code || fieldErrors.otp_code}
                    className="justify-center text-center"
                  />
                </div>
              )}

              {adminQuestions.map((q, idx) => {
                const qIndex = q.index || idx + 1;
                const qError = fieldErrors[`admin_question_${qIndex}`];
                const aError = fieldErrors[`admin_answer_${qIndex}`];
                return (
                  <div
                    key={qIndex}
                    className="p-3.5 rounded-2xl bg-surface-secondary/60 border border-border-subtle space-y-2"
                  >
                    {mode === 'admin_setup_questions' ? (
                      <div className="space-y-1.5">
                        <label
                          htmlFor={`auth-admin-qtext-${qIndex}`}
                          className="block text-xs font-bold text-content-primary"
                        >
                          {isRtl
                            ? `نص السؤال الأمني (${qIndex}) — يمكنك تعديله أو إبقاء السؤال المقترح:`
                            : `Security Question #${qIndex} (Editable):`}
                        </label>
                        <input
                          id={`auth-admin-qtext-${qIndex}`}
                          type="text"
                          required
                          aria-invalid={Boolean(qError)}
                          value={q.question_text}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAdminQuestions((prev) =>
                              prev.map((item, i) =>
                                (item.index || i + 1) === qIndex
                                  ? { ...item, question_text: val }
                                  : item
                              )
                            );
                            clearFieldError(`admin_question_${qIndex}`);
                          }}
                          className={`w-full px-3.5 py-2 rounded-xl bg-surface border ${fieldInputClass(qError)} text-content-primary text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 transition-all`}
                        />
                        <FieldError id={`auth-admin-qtext-${qIndex}-error`} message={qError} />
                      </div>
                    ) : (
                      <div className="flex items-start gap-2">
                        <HelpCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <label
                          htmlFor={`auth-admin-ans-${qIndex}`}
                          className="block text-xs font-bold text-content-primary leading-relaxed"
                        >
                          {isRtl ? `السؤال (${qIndex}): ` : `Question #${qIndex}: `}
                          <span className="font-semibold text-content-secondary">
                            {q.question_text}
                          </span>
                        </label>
                      </div>
                    )}

                    <input
                      id={`auth-admin-ans-${qIndex}`}
                      type="text"
                      required
                      autoComplete="off"
                      aria-invalid={Boolean(aError)}
                      value={adminAnswers[qIndex] ?? ''}
                      onChange={(e) => {
                        setAdminAnswers((prev) => ({
                          ...prev,
                          [qIndex]: e.target.value,
                        }));
                        clearFieldError(`admin_answer_${qIndex}`);
                      }}
                      placeholder={
                        isRtl ? 'أدخل الإجابة السرية هنا...' : 'Enter secret answer...'
                      }
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-surface border ${fieldInputClass(aError)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
                    />
                    <FieldError id={`auth-admin-ans-${qIndex}-error`} message={aError} />
                  </div>
                );
              })}

              <button
                type="submit"
                disabled={isLoading}
                data-testid="auth-admin-questions-submit"
                className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRtl ? 'جارِ التحقق والدخول...' : 'Verifying & signing in...'}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {mode === 'admin_setup_questions'
                        ? isRtl
                          ? 'تأكيد الرمز وحفظ الأسئلة الأمنية والدخول'
                          : 'Confirm Code, Save Security Questions & Sign In'
                        : isRtl
                        ? 'تأكيد الإجابات والدخول إلى المنصة'
                        : 'Verify Answers & Enter Platform'}
                    </span>
                  </>
                )}
              </button>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setTabSlideDirection('backward');
                    setMode('signin');
                    setError(null);
                    setFieldErrors({});
                    setInfoMessage(null);
                  }}
                  className="text-content-secondary hover:text-content-primary font-semibold cursor-pointer"
                >
                  {isRtl ? 'العودة إلى تسجيل الدخول' : 'Back to Sign In'}
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleRequestAdminQuestionsResetOtp}
                  data-testid="auth-admin-remake-questions-btn"
                  className="text-primary hover:underline font-semibold cursor-pointer disabled:opacity-50"
                >
                  {mode === 'admin_setup_questions'
                    ? isRtl
                      ? 'إعادة إرسال رمز التأكيد للبريد'
                      : 'Resend Confirmation Code'
                    : isRtl
                    ? 'نسيت الإجابات أو ترغب بإعادة تعيين الأسئلة عبر البريد؟'
                    : 'Forgot answers or remake security questions via email?'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Bottom Link: Back to the main page */}
      <div className="w-full max-w-md mt-5 flex items-center justify-center">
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
