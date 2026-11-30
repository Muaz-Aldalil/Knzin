'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth, AuthUser, VerifyOtpResult } from '@/hooks/useAuth';
import { apiClient, ApiError } from '@/lib/api-client';
import {
  getOrCreateAdminDeviceFingerprint,
  markAsAdminDevice,
  getAdminDeviceRecord,
} from '@/lib/admin/device';
import { resolvePostLoginDestination } from '@/lib/auth-redirect';
import { getUserErrorMessage } from '@/lib/user-error';
import GoogleIdentityButton from '@/components/auth/GoogleIdentityButton';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Mail,
  Eye,
  EyeOff,
  HelpCircle,
  Clock,
  Smartphone,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  FieldError,
  fieldInputClass,
  scrollToFieldError,
  extractApiFieldErrors,
  extractSecurityQuestionFieldErrors,
} from '@/components/ui/field-error';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from '@/components/ui/input-otp';

interface AdminQuestionPrompt {
  index: number;
  question_text: string;
}

interface AdminLoginStep1Response {
  step: 'security_questions' | 'setup_security_questions';
  challenge_token: string;
  email: string;
  is_new_device: boolean;
  ip_address?: string | null;
  device_fingerprint?: string | null;
  expires_in_seconds: number;
  dev_code?: string | null;
  questions?: AdminQuestionPrompt[];
  default_questions?: AdminQuestionPrompt[];
}

interface AdminVerifySessionResponse {
  token: string;
  user: AuthUser;
  capabilities: string[];
  session: {
    created_at: string;
    expires_at: string;
    remaining_seconds: number;
    max_age_minutes: number;
    ip_address?: string | null;
    device_fingerprint?: string | null;
  };
}

interface AdminForgotPasswordResponse {
  email: string;
  message: string;
  expires_in_seconds: number;
  dev_code?: string | null;
  questions: AdminQuestionPrompt[];
}

type AdminAuthStep =
  | 'credentials'
  | 'questions'
  | 'setup_questions'
  | 'forgot_request'
  | 'forgot_reset';

function AdminLoginContent() {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const isLoggedOut = searchParams.get('logged_out') === '1';
  const isExpired = searchParams.get('expired') === '1';

  const { login } = useAuth();

  const [step, setStep] = useState<AdminAuthStep>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [challengeToken, setChallengeToken] = useState('');
  const [isNewDevice, setIsNewDevice] = useState(false);
  const [questions, setQuestions] = useState<AdminQuestionPrompt[]>([
    { index: 1, question_text: '' },
    { index: 2, question_text: '' },
    { index: 3, question_text: '' },
  ]);
  const [answers, setAnswers] = useState<Record<number, string>>({
    1: '',
    2: '',
    3: '',
  });
  const [otpCode, setOtpCode] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleAvailable, setIsGoogleAvailable] = useState(true);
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

  useEffect(() => {
    const savedDevice = getAdminDeviceRecord();
    if (savedDevice?.adminEmail && !email) {
      setEmail(savedDevice.adminEmail);
    }

    const urlChallenge = searchParams.get('admin_challenge');
    if (urlChallenge) {
      const urlStep = searchParams.get('step');
      const urlEmail = searchParams.get('email') || '';
      const qB64 = searchParams.get('questions_b64');
      let parsedQuestions: AdminQuestionPrompt[] = [];
      if (qB64) {
        try {
          parsedQuestions = JSON.parse(atob(qB64));
        } catch {
          parsedQuestions = [];
        }
      }
      markAsAdminDevice({ adminEmail: urlEmail || undefined });
      setEmail(urlEmail);
      setChallengeToken(urlChallenge);
      if (urlStep === 'setup_security_questions') {
        setQuestions(
          parsedQuestions.length === 3
            ? parsedQuestions
            : [
                { index: 1, question_text: 'ما هو الاسم الرمزي لمشروع كنزين؟' },
                { index: 2, question_text: 'ما هي مدينة التأسيس الإدارية؟' },
                { index: 3, question_text: 'ما هو رقم المفتاح الأمني للمشرف؟' },
              ]
        );
        setStep('setup_questions');
      } else {
        setQuestions(parsedQuestions);
        setStep('questions');
      }
    }
  }, [searchParams]);

  const completeAdminRedirect = (res: AdminVerifySessionResponse) => {
    markAsAdminDevice({
      adminEmail: res.user?.email || email,
      ipAddress: res.session?.ip_address ?? null,
      deviceFingerprint: res.session?.device_fingerprint ?? getOrCreateAdminDeviceFingerprint(),
    });
    login(res.token, res.user);
    void queryClient.invalidateQueries({ queryKey: ['admin', 'session'] });

    const dest = resolvePostLoginDestination({
      redirect: searchParams.get('redirect'),
      isAdmin: true,
    });
    window.location.href = dest === '/' ? `/${locale}` : `/${locale}${dest}`;
  };

  const handleAdminGoogleChallenge = (challenge: VerifyOtpResult) => {
    markAsAdminDevice({
      adminEmail: challenge.email || email,
      deviceFingerprint: getOrCreateAdminDeviceFingerprint(),
    });

    if (!challenge.challenge_token) {
      if (challenge.token && challenge.user) {
        login(challenge.token, challenge.user);
        const dest = resolvePostLoginDestination({
          redirect: searchParams.get('redirect'),
          isAdmin: true,
        });
        window.location.href = dest === '/' ? `/${locale}` : `/${locale}${dest}`;
      }
      return;
    }

    setEmail(challenge.email || email);
    setChallengeToken(challenge.challenge_token);
    setIsNewDevice(Boolean(challenge.is_new_device));
    setAnswers({ 1: '', 2: '', 3: '' });
    setOtpCode(challenge.dev_code || '');
    setError(null);
    setFieldErrors({});

    if (challenge.step === 'setup_security_questions') {
      setQuestions(
        challenge.default_questions && challenge.default_questions.length === 3
          ? challenge.default_questions
          : [
              { index: 1, question_text: 'ما هو الاسم الرمزي لمشروع كنزين؟' },
              { index: 2, question_text: 'ما هي مدينة التأسيس الإدارية؟' },
              { index: 3, question_text: 'ما هو رقم المفتاح الأمني للمشرف؟' },
            ]
      );
      setStep('setup_questions');
      setInfoMessage(
        isRtl
          ? 'تم التحقق من حساب Google. يرجى إدخال رمز التأكيد المرسل لبريدك وإعداد الأسئلة الأمنية الثلاثة للمشرف.'
          : 'Google account verified. Enter the 6-digit email verification code and configure your 3 Admin Security Questions.'
      );
    } else {
      setQuestions(challenge.questions ?? challenge.default_questions ?? []);
      setStep('questions');
      setInfoMessage(
        isRtl
          ? 'تم التحقق من حساب Google. يرجى الإجابة على الأسئلة الأمنية الثلاثة لفتح الجلسة.'
          : 'Google account verified. Please answer your 3 security questions to start your session.'
      );
    }
  };

  const handleRequestQuestionsResetOtp = async () => {
    if (!challengeToken) return;
    setIsLoading(true);
    setError(null);
    setFieldErrors({});
    setInfoMessage(null);

    try {
      const res = await apiClient<AdminLoginStep1Response & { message?: string }>(
        '/admin/auth/questions/send-reset-otp',
        {
          method: 'POST',
          body: JSON.stringify({ challenge_token: challengeToken }),
        }
      );

      setChallengeToken(res.challenge_token || challengeToken);
      if (res.default_questions && res.default_questions.length === 3) {
        setQuestions(res.default_questions);
      }
      setAnswers({ 1: '', 2: '', 3: '' });
      setOtpCode(res.dev_code || '');
      setStep('setup_questions');
      setInfoMessage(
        res.message ||
          (isRtl
            ? `تم إرسال رمز التأكيد المكون من 6 أرقام إلى ${res.email || email} لإعادة تعيين الأسئلة الأمنية.`
            : `A 6-digit confirmation code was sent to ${res.email || email} to remake your security questions.`)
      );
    } catch (err) {
      const msg = getUserErrorMessage(
        err,
        locale,
        'تعذر إرسال رمز إعادة تعيين الأسئلة الأمنية.',
        'Failed to send security questions reset code.',
        'auth'
      );
      setFieldErrors({ answer_1: msg });
      scrollToFieldError('admin-q-1');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 1: Verify Admin Email + Password
  const handleStep1Submit = async (e?: React.FormEvent, overrideEmail?: string, overridePassword?: string) => {
    if (e) e.preventDefault();
    const targetEmail = (overrideEmail ?? email).trim().toLowerCase();
    const targetPassword = overridePassword ?? password;

    const nextErrors: Record<string, string> = {};
    if (!targetEmail || !targetEmail.includes('@')) {
      nextErrors.email = isRtl
        ? 'يرجى إدخال بريد إلكتروني إداري صحيح (مثال: admin@knzin.com).'
        : 'Please enter a valid administrator email address (e.g. admin@knzin.com).';
    }
    if (targetPassword.length < 6) {
      nextErrors.password = isRtl
        ? 'يرجى إدخال كلمة المرور الإدارية (6 أحرف على الأقل).'
        : 'Please enter the administrator password (at least 6 characters).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      scrollToFieldError(nextErrors.email ? 'admin-email' : 'admin-password');
      return;
    }

    setIsLoading(true);
    setError(null);
    setFieldErrors({});
    setInfoMessage(null);

    try {
      const deviceFp = getOrCreateAdminDeviceFingerprint();
      const res = await apiClient<AdminLoginStep1Response>('/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: targetEmail,
          password: targetPassword,
          device_fingerprint: deviceFp,
        }),
      });

      markAsAdminDevice({
        adminEmail: targetEmail,
        ipAddress: res.ip_address ?? null,
        deviceFingerprint: res.device_fingerprint ?? deviceFp,
      });

      setEmail(targetEmail);
      setChallengeToken(res.challenge_token);
      setIsNewDevice(Boolean(res.is_new_device));
      setAnswers({ 1: '', 2: '', 3: '' });
      setOtpCode(res.dev_code || '');

      if (res.step === 'setup_security_questions') {
        setQuestions(
          res.default_questions ?? [
            { index: 1, question_text: 'ما هو الاسم الرمزي لمشروع كنزين؟' },
            { index: 2, question_text: 'ما هي مدينة التأسيس الإدارية؟' },
            { index: 3, question_text: 'ما هو رقم المفتاح الأمني للمشرف؟' },
          ]
        );
        setStep('setup_questions');
        setInfoMessage(
          isRtl
            ? 'الخطوة 2: يرجى إدخال رمز التحقق المرسل لبريدك وإعداد الأسئلة الأمنية الثلاثة للمشرف.'
            : 'Step 2: Enter the 6-digit email verification code and configure your 3 Admin Security Questions.'
        );
      } else {
        setQuestions(res.questions ?? []);
        setStep('questions');
        setInfoMessage(
          isRtl
            ? 'الخطوة 2 من 2: تم التحقق من كلمة المرور. يرجى الإجابة على الأسئلة الأمنية الثلاثة لإصدار جلسة الإدارة (8 ساعات).'
            : 'Step 2 of 2: Password verified. Please answer your 3 security questions to start your 8-hour Admin session.'
        );
      }
    } catch (err) {
      const fallbackMsg = isRtl
        ? 'بيانات الدخول الإدارية غير صحيحة أو الحساب غير مصرح له.'
        : 'Invalid administrative credentials or unauthorized account.';
      const isEmailError =
        err instanceof ApiError &&
        (err.code === 'ERR_UNAUTHORIZED_ADMIN' || err.code === 'ERR_USER_NOT_FOUND');
      const { fieldErrors: apiErrors, firstFieldKey } = extractApiFieldErrors(
        err,
        isEmailError ? 'email' : 'password',
        fallbackMsg
      );
      setFieldErrors(apiErrors);
      scrollToFieldError(firstFieldKey === 'email' ? 'admin-email' : 'admin-password');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify the 3 Security Questions
  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();

    const a1 = (answers[1] ?? '').trim();
    const a2 = (answers[2] ?? '').trim();
    const a3 = (answers[3] ?? '').trim();

    const nextErrors: Record<string, string> = {};
    let firstErroredInputId: string | undefined;

    if (step === 'setup_questions' && otpCode.trim().length !== 6) {
      nextErrors.otp_code = isRtl
        ? 'يرجى إدخال رمز التحقق المكون من 6 أرقام المرسل إلى بريدك الإلكتروني.'
        : 'Please enter the 6-digit verification code sent to your email.';
      firstErroredInputId = 'admin-setup-otp';
    }

    for (const idx of [1, 2, 3]) {
      if (step === 'setup_questions') {
        const qText = (questions[idx - 1]?.question_text ?? '').trim();
        if (!qText) {
          nextErrors[`question_${idx}`] = isRtl
            ? `يرجى كتابة نص السؤال الأمني (${idx}).`
            : `Please enter the text for security question #${idx}.`;
          if (!firstErroredInputId) firstErroredInputId = `admin-qtext-${idx}`;
        }
      }
      const ans = (answers[idx] ?? '').trim();
      if (!ans) {
        nextErrors[`answer_${idx}`] = isRtl
          ? `يرجى إدخال الإجابة السرية للسؤال الأمني (${idx}).`
          : `Please enter the secret answer for security question #${idx}.`;
        if (!firstErroredInputId) firstErroredInputId = `admin-q-${idx}`;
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
      const deviceFp = getOrCreateAdminDeviceFingerprint();
      const payload: Record<string, unknown> = {
        challenge_token: challengeToken,
        device_fingerprint: deviceFp,
        answers: [
          { index: 1, answer: a1, question_text: questions[0]?.question_text },
          { index: 2, answer: a2, question_text: questions[1]?.question_text },
          { index: 3, answer: a3, question_text: questions[2]?.question_text },
        ],
      };

      if (step === 'setup_questions') {
        payload.otp_code = otpCode.trim();
        payload.questions = {
          1: questions[0]?.question_text,
          2: questions[1]?.question_text,
          3: questions[2]?.question_text,
        };
      }

      const res = await apiClient<AdminVerifySessionResponse>('/admin/auth/verify-questions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      completeAdminRedirect(res);
    } catch (err) {
      const errMessage = getUserErrorMessage(
        err,
        locale,
        'إجابات الأسئلة الأمنية غير صحيحة.',
        'Security question answers are incorrect.',
        'auth'
      );
      const rawHint = err instanceof Error ? err.message : '';
      const isOtpError =
        step === 'setup_questions' &&
        (rawHint.includes('رمز') ||
          rawHint.toLowerCase().includes('code') ||
          rawHint.toLowerCase().includes('otp') ||
          (err instanceof ApiError && Boolean(err.errors?.otp_code || err.errors?.code)));

      if (isOtpError) {
        setFieldErrors({ otp_code: errMessage });
        scrollToFieldError('admin-setup-otp');
      } else {
        const { fieldErrors: qFieldErrors, firstInputId } = extractSecurityQuestionFieldErrors(
          err,
          errMessage,
          'answer_',
          'admin-q-',
          'question_',
          'admin-qtext-'
        );
        setFieldErrors(qFieldErrors);
        scrollToFieldError(firstInputId);
      }
      setIsLoading(false);
    }
  };

  // Step 3a: Request Admin Password Restore (OTP + Security Questions)
  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = email.trim().toLowerCase();

    if (!targetEmail || !targetEmail.includes('@')) {
      setFieldErrors({
        forgot_email: isRtl
          ? 'يرجى إدخال بريد إلكتروني إداري صحيح لإرسال رمز الاستعادة.'
          : 'Please enter a valid administrator email to receive the recovery code.',
      });
      scrollToFieldError('admin-forgot-email');
      return;
    }

    setIsLoading(true);
    setError(null);
    setFieldErrors({});
    setInfoMessage(null);

    try {
      const res = await apiClient<AdminForgotPasswordResponse>('/admin/auth/password/forgot', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail }),
      });

      setEmail(targetEmail);
      setQuestions(res.questions ?? []);
      setAnswers({ 1: '', 2: '', 3: '' });
      setOtpCode(res.dev_code || '');
      setPassword('');
      setPasswordConfirmation('');
      setStep('forgot_reset');
      setInfoMessage(
        res.message ||
          (isRtl
            ? `تم إرسال رمز التحقق (6 أرقام) إلى ${targetEmail}. يرجى إدخال الرمز والإجابة على الأسئلة الأمنية الثلاثة.`
            : `A 6-digit OTP was sent to ${targetEmail}. Please enter the code and answer all 3 security questions.`)
      );
    } catch (err) {
      const fallbackMsg = isRtl
        ? 'تعذر بدء استعادة كلمة المرور الإدارية.'
        : 'Failed to initiate admin password recovery.';
      const { fieldErrors: apiErrors } = extractApiFieldErrors(err, 'forgot_email', fallbackMsg, {
        email: 'forgot_email',
      });
      setFieldErrors(apiErrors);
      scrollToFieldError('admin-forgot-email');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3b: Complete Admin Password Restore (Requires BOTH 6-digit OTP AND 3 Security Questions)
  const handleForgotResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const a1 = (answers[1] ?? '').trim();
    const a2 = (answers[2] ?? '').trim();
    const a3 = (answers[3] ?? '').trim();

    const nextErrors: Record<string, string> = {};
    let firstErroredInputId: string | undefined;

    if (otpCode.trim().length !== 6) {
      nextErrors.reset_otp = isRtl
        ? 'رمز الاستعادة المرسل للبريد يجب أن يتكون من 6 أرقام.'
        : 'The email verification code must be 6 digits.';
      firstErroredInputId = 'admin-reset-otp';
    }

    for (const idx of [1, 2, 3]) {
      if (!(answers[idx] ?? '').trim()) {
        nextErrors[`reset_answer_${idx}`] = isRtl
          ? `يرجى إدخال الإجابة السرية للسؤال الأمني (${idx}).`
          : `Please enter the secret answer for security question #${idx}.`;
        if (!firstErroredInputId) firstErroredInputId = `reset-q-${idx}`;
      }
    }

    if (password.length < 8) {
      nextErrors.reset_password = isRtl
        ? 'كلمة المرور الإدارية الجديدة يجب أن تتكون من 8 أحرف على الأقل.'
        : 'New admin password must be at least 8 characters.';
      if (!firstErroredInputId) firstErroredInputId = 'admin-new-pwd';
    }

    if (!passwordConfirmation || password !== passwordConfirmation) {
      nextErrors.reset_password_confirmation = isRtl
        ? 'تأكيد كلمة المرور غير مطابق لكلمة المرور الجديدة.'
        : 'Password confirmation does not match the new password.';
      if (!firstErroredInputId) firstErroredInputId = 'admin-new-pwd-confirm';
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
      const deviceFp = getOrCreateAdminDeviceFingerprint();
      const res = await apiClient<AdminVerifySessionResponse>('/admin/auth/password/reset', {
        method: 'POST',
        body: JSON.stringify({
          email,
          code: otpCode.trim(),
          answers: [
            { index: 1, answer: a1 },
            { index: 2, answer: a2 },
            { index: 3, answer: a3 },
          ],
          password,
          password_confirmation: passwordConfirmation,
          device_fingerprint: deviceFp,
        }),
      });

      completeAdminRedirect(res);
    } catch (err) {
      const errMessage = getUserErrorMessage(
        err,
        locale,
        'تعذر استعادة كلمة المرور الإدارية.',
        'Failed to reset admin password.',
        'auth'
      );
      const rawHint = err instanceof Error ? err.message : '';
      const isQuestionsErr =
        (err instanceof ApiError &&
          (err.code === 'ERR_ADMIN_QUESTIONS_FAILED' ||
            Array.isArray(err.data?.failed_question_indices) ||
            Boolean(err.errors?.answer_1 || err.errors?.answer_2 || err.errors?.answer_3))) ||
        rawHint.includes('سؤال') ||
        rawHint.includes('أسئلة') ||
        rawHint.includes('الإجابة') ||
        rawHint.toLowerCase().includes('question') ||
        rawHint.toLowerCase().includes('wrong answer');

      if (
        !isQuestionsErr &&
        (rawHint.includes('رمز') ||
          rawHint.toLowerCase().includes('code') ||
          rawHint.toLowerCase().includes('otp') ||
          (err instanceof ApiError && Boolean(err.errors?.otp_code || err.errors?.code)))
      ) {
        setFieldErrors({ reset_otp: errMessage });
        scrollToFieldError('admin-reset-otp');
      } else if (isQuestionsErr) {
        const { fieldErrors: qFieldErrors, firstInputId } = extractSecurityQuestionFieldErrors(
          err,
          errMessage,
          'reset_answer_',
          'reset-q-'
        );
        setFieldErrors(qFieldErrors);
        scrollToFieldError(firstInputId);
      } else {
        setFieldErrors({ reset_password: errMessage });
        scrollToFieldError('admin-new-pwd');
      }
      setIsLoading(false);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen bg-app-bg text-content-primary flex flex-col items-center justify-center px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="w-full max-w-lg bg-surface border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-sm">
        {/* Dedicated Admin Security Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <h1 className="text-2xl font-bold text-content-primary">
            {step === 'credentials' && (isRtl ? 'تسجيل دخول المشرفين' : 'Administrator Sign In')}
            {step === 'questions' && (isRtl ? 'التحقق الأمني متعدد الأسئلة' : 'Multi-Question Security Challenge')}
            {step === 'setup_questions' && (isRtl ? 'إعداد الأسئلة الأمنية للمشرف' : 'Configure Admin Security Questions')}
            {step === 'forgot_request' && (isRtl ? 'استعادة كلمة مرور المشرف' : 'Admin Password Recovery')}
            {step === 'forgot_reset' && (isRtl ? 'التحقق المزدوج وتعيين كلمة مرور المشرف' : 'Dual Verification & Admin Password Reset')}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-content-secondary max-w-md">
            {step === 'credentials' &&
              (isRtl
                ? 'يتطلب الدخول الإداري التحقق من البريد الإلكتروني وكلمة المرور متبوعاً بالإجابة على الأسئلة الأمنية. تنتهي الجلسة تلقائياً بعد 8 ساعات.'
                : 'Admin access requires Email + Password followed by your 3 Security Questions. Sessions automatically expire after 8 hours.')}
            {step === 'questions' &&
              (isRtl
                ? 'أجب على الأسئلة الأمنية الثلاثة الخاصة بحسابك الإداري لفتح جلسة عمل لمدة 8 ساعات.'
                : 'Answer all 3 personal security questions to unlock an 8-hour administrative session.')}
            {step === 'setup_questions' &&
              (isRtl
                ? 'أدخل رمز التحقق المرسل لبريدك وحدد إجاباتك السرية الثلاث (تُحفظ مشفرة في قاعدة البيانات).'
                : 'Enter the 6-digit email OTP and save your 3 secret answers (stored hashed in the database).')}
            {step === 'forgot_request' &&
              (isRtl
                ? 'أدخل بريد المشرف لإرسال رمز التحقق (OTP) وتحميل الأسئلة الأمنية الثلاثة.'
                : 'Enter your admin email to receive a 6-digit OTP and load your 3 security questions.')}
            {step === 'forgot_reset' &&
              (isRtl
                ? 'يتطلب استعادة كلمة مرور المشرف إدخال رمز البريد (6 أرقام) + الإجابة على الأسئلة الثلاثة معاً.'
                : 'Resetting an admin password requires BOTH the 6-digit Email OTP AND all 3 security question answers.')}
          </p>
        </div>

        {/* 8-Hour Policy & Device Telemetry Pill */}
        <div className="mb-6 p-3 rounded-2xl bg-surface-secondary border border-border-subtle flex flex-wrap items-center justify-between gap-2 text-xs text-content-secondary">
          <div className="flex items-center gap-1.5 font-semibold">
            <Clock className="w-4 h-4 text-primary shrink-0" />
            <span>{isRtl ? 'مدة الجلسة: 8 ساعات (480 دقيقة)' : 'Session TTL: 8 Hours (480 mins)'}</span>
          </div>
          {(step === 'questions' || step === 'setup_questions') && (
            <div className="flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400">
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>
                {isNewDevice
                  ? (isRtl ? 'جهاز جديد — تحقق كامل مطلوب' : 'New Device — Full Challenge Required')
                  : (isRtl ? 'إعادة مصادقة الجلسة' : 'Session Re-authentication')}
              </span>
            </div>
          )}
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-3 text-sm text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {infoMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-primary/10 border border-primary/20 flex items-start gap-3 text-sm text-primary">
            <span>{infoMessage}</span>
          </div>
        )}

        {isLoggedOut && !infoMessage && !error && (
          <div
            data-testid="admin-auth-logout-alert"
            className="mb-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3 text-sm text-emerald-700 dark:text-emerald-400"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
            <div className="space-y-0.5">
              <p className="font-bold text-sm text-emerald-800 dark:text-emerald-300">
                {isRtl ? 'تم إنهاء جلسة الإدارة بأمان' : 'Admin Session Closed Securely'}
              </p>
              <p className="text-xs text-content-secondary">
                {isRtl
                  ? 'يتطلب الدخول مجدداً إدخال البريد الإلكتروني وكلمة المرور والإجابة على الأسئلة الأمنية.'
                  : 'Re-entering requires your email, password, and security question verification.'}
              </p>
            </div>
          </div>
        )}

        {isExpired && !infoMessage && !error && (
          <div
            data-testid="admin-auth-expired-alert"
            className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3 text-sm text-amber-700 dark:text-amber-400"
          >
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="space-y-0.5">
              <p className="font-bold text-sm text-amber-800 dark:text-amber-300">
                {isRtl ? 'انتهت جلسة الـ 8 ساعات الإدارية' : '8-Hour Admin Session Expired'}
              </p>
              <p className="text-xs text-content-secondary">
                {isRtl
                  ? 'تم حفظ مسوداتك تلقائياً. يرجى إدخال البريد الإلكتروني وكلمة المرور والإجابة على الأسئلة الأمنية للمتابعة.'
                  : 'Your drafts were saved automatically. Please enter your email, password, and security questions to resume.'}
              </p>
            </div>
          </div>
        )}

        {/* STEP 1: GOOGLE FIRST + ADMIN EMAIL & PASSWORD */}
        {step === 'credentials' && (
          <div className="space-y-4">
            <div className={isGoogleAvailable ? 'pb-1' : 'hidden'}>
              <GoogleIdentityButton
                onAdminChallenge={handleAdminGoogleChallenge}
                onSuccess={(res) => {
                  if (res) {
                    handleAdminGoogleChallenge(res);
                  }
                }}
                onError={(err) => setError(err)}
                onAvailabilityChange={setIsGoogleAvailable}
              />

              {isGoogleAvailable && (
                <div className="relative my-5 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border-subtle" />
                  </div>
                  <span className="relative bg-surface px-3 text-xs font-semibold text-content-muted">
                    {isRtl ? 'أو الدخول بالبريد الإلكتروني الإداري' : 'OR SIGN IN WITH ADMIN EMAIL'}
                  </span>
                </div>
              )}
            </div>

            <form onSubmit={handleStep1Submit} noValidate className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-content-secondary mb-2">
                {isRtl ? 'البريد الإلكتروني الإداري' : 'Administrator Email'}
              </label>
              <div className="relative" dir="ltr">
                <Mail className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  required
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  placeholder="admin@knzin.com"
                  dir="ltr"
                  className={`w-full ps-11 pe-4 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.email)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
                />
              </div>
              <FieldError id="admin-email-error" message={fieldErrors.email} />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="admin-password" className="block text-xs font-semibold text-content-secondary">
                  {isRtl ? 'كلمة المرور الإدارية' : 'Administrator Password'}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setStep('forgot_request');
                    setError(null);
                    setFieldErrors({});
                    setInfoMessage(null);
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  {isRtl ? 'استعادة كلمة مرور المشرف؟' : 'Restore Admin Password?'}
                </button>
              </div>
              <div className="relative" dir="ltr">
                <Lock className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  aria-invalid={Boolean(fieldErrors.password)}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError('password');
                  }}
                  placeholder="••••••••"
                  dir="ltr"
                  className={`w-full ps-11 pe-11 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.password)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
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
              <FieldError id="admin-password-error" message={fieldErrors.password} />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isRtl ? 'جارِ التحقق من الهوية...' : 'Verifying credentials...'}</span>
                </>
              ) : (
                <>
                  <span>{isRtl ? 'المتابعة إلى الأسئلة الأمنية' : 'Continue to Security Questions'}</span>
                  {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </>
              )}
            </button>
          </form>
          </div>
        )}

        {/* STEP 2: 3 SECURITY QUESTIONS CHALLENGE (OR FIRST-TIME SETUP / REMAKE) */}
        {(step === 'questions' || step === 'setup_questions') && (
          <form onSubmit={handleStep2Submit} noValidate className="space-y-4">
            {step === 'setup_questions' && (
              <div className="space-y-2.5 pb-2 border-b border-border-subtle">
                <label htmlFor="admin-setup-otp" className="block text-xs font-semibold text-content-secondary text-center">
                  {isRtl ? 'رمز التحقق المرسل للبريد (6 أرقام — يدعم اللصق)' : '6-Digit Email OTP (Supports Paste)'}
                </label>
                <div className="flex justify-center" dir="ltr">
                  <InputOTP
                    id="admin-setup-otp"
                    maxLength={6}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    aria-invalid={Boolean(fieldErrors.otp_code)}
                    value={otpCode}
                    onChange={(val) => {
                      setOtpCode(val.replace(/\D/g, ''));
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
                  id="admin-setup-otp-error"
                  message={fieldErrors.otp_code}
                  className="justify-center text-center"
                />
              </div>
            )}

            {questions.map((q, idx) => {
              const qIndex = q.index || idx + 1;
              const qError = fieldErrors[`question_${qIndex}`];
              const aError = fieldErrors[`answer_${qIndex}`];
              return (
                <div key={qIndex} className="p-3.5 rounded-2xl bg-surface-secondary/60 border border-border-subtle space-y-2">
                  {step === 'setup_questions' ? (
                    <div className="space-y-1.5">
                      <label
                        htmlFor={`admin-qtext-${qIndex}`}
                        className="block text-xs font-bold text-content-primary"
                      >
                        {isRtl
                          ? `نص السؤال الأمني (${qIndex}) — يمكنك تعديله أو إبقاء السؤال المقترح:`
                          : `Security Question #${qIndex} (Editable):`}
                      </label>
                      <input
                        id={`admin-qtext-${qIndex}`}
                        type="text"
                        required
                        aria-invalid={Boolean(qError)}
                        value={q.question_text}
                        onChange={(e) => {
                          const val = e.target.value;
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              (item.index || i + 1) === qIndex
                                ? { ...item, question_text: val }
                                : item
                            )
                          );
                          clearFieldError(`question_${qIndex}`);
                        }}
                        className={`w-full px-3.5 py-2 rounded-xl bg-surface border ${fieldInputClass(qError)} text-content-primary text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 transition-all`}
                      />
                      <FieldError id={`admin-qtext-${qIndex}-error`} message={qError} />
                    </div>
                  ) : (
                    <div className="flex items-start gap-2">
                      <HelpCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <label
                        htmlFor={`admin-q-${qIndex}`}
                        className="block text-xs font-bold text-content-primary leading-relaxed"
                      >
                        {isRtl ? `السؤال (${qIndex}): ` : `Question #${qIndex}: `}
                        <span className="font-semibold text-content-secondary">{q.question_text}</span>
                      </label>
                    </div>
                  )}
                  <input
                    id={`admin-q-${qIndex}`}
                    type="text"
                    required
                    autoComplete="off"
                    aria-invalid={Boolean(aError)}
                    value={answers[qIndex] ?? ''}
                    onChange={(e) => {
                      setAnswers((prev) => ({
                        ...prev,
                        [qIndex]: e.target.value,
                      }));
                      clearFieldError(`answer_${qIndex}`);
                    }}
                    placeholder={isRtl ? 'أدخل الإجابة السرية هنا...' : 'Enter secret answer...'}
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-surface border ${fieldInputClass(aError)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
                  />
                  <FieldError id={`admin-q-${qIndex}-error`} message={aError} />
                </div>
              );
            })}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isRtl ? 'جارِ التحقق وفتح الجلسة...' : 'Verifying & opening session...'}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {step === 'setup_questions'
                      ? (isRtl ? 'تأكيد الرمز وحفظ الأسئلة الأمنية والدخول' : 'Confirm Code, Save Security Questions & Enter')
                      : (isRtl ? 'تأكيد الإجابات والدخول للوحة الإدارة' : 'Verify Answers & Enter Admin Portal')}
                  </span>
                </>
              )}
            </button>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setError(null);
                  setFieldErrors({});
                  setInfoMessage(null);
                }}
                className="font-semibold text-content-secondary hover:text-content-primary cursor-pointer"
              >
                {isRtl ? 'العودة إلى إدخال البريد وكلمة المرور' : 'Back to Email & Password'}
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={handleRequestQuestionsResetOtp}
                data-testid="admin-login-remake-questions-btn"
                className="font-semibold text-primary hover:underline cursor-pointer disabled:opacity-50"
              >
                {step === 'setup_questions'
                  ? (isRtl ? 'إعادة إرسال رمز التأكيد للبريد' : 'Resend Confirmation Code')
                  : (isRtl ? 'نسيت الإجابات أو ترغب بإعادة تعيين الأسئلة عبر البريد؟' : 'Forgot answers or remake security questions via email?')}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3A: ADMIN FORGOT PASSWORD REQUEST */}
        {step === 'forgot_request' && (
          <form onSubmit={handleForgotRequest} noValidate className="space-y-4">
            <div>
              <label htmlFor="admin-forgot-email" className="block text-xs font-semibold text-content-secondary mb-2">
                {isRtl ? 'البريد الإلكتروني للمشرف' : 'Administrator Email'}
              </label>
              <div className="relative" dir="ltr">
                <Mail className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-content-muted pointer-events-none" />
                <input
                  id="admin-forgot-email"
                  type="email"
                  required
                  aria-invalid={Boolean(fieldErrors.forgot_email)}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('forgot_email');
                  }}
                  placeholder="admin@knzin.com"
                  dir="ltr"
                  className={`w-full ps-11 pe-4 py-3 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.forgot_email)} text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 text-sm font-medium transition-all`}
                />
              </div>
              <FieldError id="admin-forgot-email-error" message={fieldErrors.forgot_email} />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isRtl ? 'جارِ إرسال الرمز...' : 'Sending recovery code...'}</span>
                </>
              ) : (
                <>
                  <span>{isRtl ? 'إرسال رمز التحقق وتحميل الأسئلة الأمنية' : 'Send OTP & Load Security Questions'}</span>
                  {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </>
              )}
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setError(null);
                  setFieldErrors({});
                  setInfoMessage(null);
                }}
                className="text-xs font-semibold text-content-secondary hover:text-content-primary cursor-pointer"
              >
                {isRtl ? 'العودة لتسجيل دخول المشرف' : 'Back to Admin Sign In'}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3B: ADMIN FORGOT PASSWORD RESET (OTP + 3 QUESTIONS + NEW PASSWORD) */}
        {step === 'forgot_reset' && (
          <form onSubmit={handleForgotResetSubmit} noValidate className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="admin-reset-otp" className="block text-xs font-semibold text-content-secondary text-center">
                {isRtl ? '1. رمز الاستعادة المرسل للبريد (6 أرقام — يدعم اللصق)' : '1. 6-Digit Email OTP (Supports Paste)'}
              </label>
              <div className="flex justify-center" dir="ltr">
                <InputOTP
                  id="admin-reset-otp"
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  aria-invalid={Boolean(fieldErrors.reset_otp)}
                  value={otpCode}
                  onChange={(val) => {
                    setOtpCode(val.replace(/\D/g, ''));
                    clearFieldError('reset_otp');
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
                id="admin-reset-otp-error"
                message={fieldErrors.reset_otp}
                className="justify-center text-center"
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-border-subtle">
              <p className="text-xs font-bold text-content-primary">
                {isRtl ? '2. أجب على الأسئلة الأمنية الثلاثة للمشرف:' : '2. Answer all 3 Admin Security Questions:'}
              </p>
              {questions.map((q, idx) => {
                const qIndex = q.index || idx + 1;
                const resetAnsError = fieldErrors[`reset_answer_${qIndex}`];
                return (
                  <div key={qIndex} className="p-3 rounded-2xl bg-surface-secondary/60 border border-border-subtle space-y-1.5">
                    <label htmlFor={`reset-q-${qIndex}`} className="block text-xs font-semibold text-content-secondary">
                      {qIndex}. {q.question_text}
                    </label>
                    <input
                      id={`reset-q-${qIndex}`}
                      type="text"
                      required
                      autoComplete="off"
                      aria-invalid={Boolean(resetAnsError)}
                      value={answers[qIndex] ?? ''}
                      onChange={(e) => {
                        setAnswers((prev) => ({
                          ...prev,
                          [qIndex]: e.target.value,
                        }));
                        clearFieldError(`reset_answer_${qIndex}`);
                      }}
                      placeholder={isRtl ? 'الإجابة السرية...' : 'Secret answer...'}
                      className={`w-full px-3 py-2 rounded-xl bg-surface border ${fieldInputClass(resetAnsError)} text-content-primary text-sm focus:outline-none focus:ring-2 transition-all`}
                    />
                    <FieldError id={`reset-q-${qIndex}-error`} message={resetAnsError} />
                  </div>
                );
              })}
            </div>

            <div className="space-y-3 pt-2 border-t border-border-subtle">
              <div>
                <label htmlFor="admin-new-pwd" className="block text-xs font-semibold text-content-secondary mb-1.5">
                  {isRtl ? '3. كلمة المرور الإدارية الجديدة (8 أحرف على الأقل)' : '3. New Admin Password (Min 8 chars)'}
                </label>
                <input
                  id="admin-new-pwd"
                  type="password"
                  required
                  minLength={8}
                  aria-invalid={Boolean(fieldErrors.reset_password)}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError('reset_password');
                  }}
                  placeholder="••••••••"
                  dir="ltr"
                  className={`w-full px-4 py-2.5 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.reset_password)} text-content-primary text-sm focus:outline-none focus:ring-2 transition-all`}
                />
                <FieldError id="admin-new-pwd-error" message={fieldErrors.reset_password} />
              </div>
              <div>
                <label htmlFor="admin-new-pwd-confirm" className="block text-xs font-semibold text-content-secondary mb-1.5">
                  {isRtl ? 'تأكيد كلمة المرور الإدارية الجديدة' : 'Confirm New Admin Password'}
                </label>
                <input
                  id="admin-new-pwd-confirm"
                  type="password"
                  required
                  minLength={8}
                  aria-invalid={Boolean(fieldErrors.reset_password_confirmation)}
                  value={passwordConfirmation}
                  onChange={(e) => {
                    setPasswordConfirmation(e.target.value);
                    clearFieldError('reset_password_confirmation');
                  }}
                  placeholder="••••••••"
                  dir="ltr"
                  className={`w-full px-4 py-2.5 rounded-xl bg-surface-secondary border ${fieldInputClass(fieldErrors.reset_password_confirmation)} text-content-primary text-sm focus:outline-none focus:ring-2 transition-all`}
                />
                <FieldError
                  id="admin-new-pwd-confirm-error"
                  message={fieldErrors.reset_password_confirmation}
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
                  <span>{isRtl ? 'جارِ التحقق وتحديث كلمة المرور...' : 'Verifying & resetting password...'}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isRtl ? 'تحديث كلمة مرور المشرف والدخول' : 'Reset Admin Password & Enter Portal'}</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Footer Switch to Learner Sign In */}
        <div className="mt-6 pt-5 border-t border-border-subtle flex items-center justify-center text-xs text-content-secondary">
          <Link
            href={`/${locale}/auth/login?mode=learner`}
            data-testid="admin-login-switch-to-learner"
            className="hover:text-primary font-semibold transition-colors"
          >
            {isRtl ? 'دخول المتدربين' : 'Learner Sign In'}
          </Link>
        </div>
      </div>

      {/* Bottom Link: Back to the main page (matches normal users /auth/login) */}
      <div className="w-full max-w-lg mt-5 flex items-center justify-center">
        <Link
          href={`/${locale}`}
          data-testid="admin-back-to-home"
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

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <AdminLoginContent />
    </Suspense>
  );
}
