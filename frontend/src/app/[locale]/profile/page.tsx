'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname, useRouter, saveScrollForLocaleSwitch } from '@/i18n/routing';
import { useTheme } from '@/components/providers/ThemeProvider';
import { usePwa } from '@/components/pwa/PwaProvider';
import { useAuth } from '@/hooks/useAuth';
import { useAdminAccess } from '@/hooks/admin/useAdminAccess';
import { useLearnerTickets } from '@/hooks/useLearnerTickets';
import {
  resolveAvatarUrl,
  updateProfileName,
  updateUserSettings,
  uploadProfileAvatar,
  validateAvatarFile,
} from '@/lib/api/profile';
import {
  User as UserIcon,
  LogIn,
  LogOut,
  Loader2,
  Camera,
  Pencil,
  Save,
  X,
  AlertCircle,
  CheckCircle2,
  Mail,
  ShieldCheck,
  Shield,
  Ticket,
  Users,
  Sun,
  Moon,
  Globe,
  Smartphone,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';

export default function ProfilePage() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const isRtl = locale === 'ar';
  const tCommon = useTranslations('common');
  const tNav = useTranslations('nav');
  const tPwa = useTranslations('pwa');

  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const { isStandalone, triggerInstall } = usePwa();

  const { user, token, isLoading, logout, updateUser } = useAuth();
  const { isAdmin } = useAdminAccess(token);
  const { totalTickets } = useLearnerTickets();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const ChevronIcon = isRtl ? ChevronLeft : ChevronRight;

  const savedDisplayName = user?.displayName ?? user?.display_name ?? '';
  const savedAvatarUrl = user?.avatarUrl ?? user?.avatar_url ?? null;

  // Name editing state
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(savedDisplayName);
  const [isSavingName, setIsSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSuccess, setNameSuccess] = useState<string | null>(null);

  // Avatar upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [previewAvatarUrl, setPreviewAvatarUrl] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarSuccess, setAvatarSuccess] = useState<string | null>(null);
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  // Keep name input synchronized with saved user profile when not actively editing
  useEffect(() => {
    if (!isEditingName) {
      setNameInput(savedDisplayName);
    }
  }, [savedDisplayName, isEditingName]);

  // Reset image load error whenever the saved avatar URL changes
  useEffect(() => {
    setAvatarLoadError(false);
  }, [savedAvatarUrl]);

  // Clean up object URL on unmount or when preview changes
  useEffect(() => {
    return () => {
      if (previewAvatarUrl) {
        URL.revokeObjectURL(previewAvatarUrl);
      }
    };
  }, [previewAvatarUrl]);

  const resolvedSavedAvatar = !avatarLoadError ? resolveAvatarUrl(savedAvatarUrl) : null;
  const activeAvatarSrc = previewAvatarUrl ?? resolvedSavedAvatar;

  const handleStartEditName = () => {
    setNameInput(savedDisplayName || (user?.email ? user.email.split('@')[0] : ''));
    setNameError(null);
    setNameSuccess(null);
    setIsEditingName(true);
  };

  const handleCancelEditName = () => {
    setNameInput(savedDisplayName);
    setNameError(null);
    setIsEditingName(false);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingName) return;

    setNameError(null);
    setNameSuccess(null);

    const normalized = nameInput.trim().replace(/\s+/g, ' ');
    if (!normalized) {
      setNameError(
        isRtl ? 'يرجى إدخال الاسم المعروض وعدم تركه فارغاً.' : 'Please enter a valid display name.'
      );
      return;
    }
    if (normalized.length < 2) {
      setNameError(
        isRtl
          ? 'يجب أن يتكون الاسم من حرفين على الأقل.'
          : 'Display name must be at least 2 characters.'
      );
      return;
    }
    if (normalized.length > 100) {
      setNameError(
        isRtl
          ? 'يجب ألا يتجاوز الاسم 100 حرف.'
          : 'Display name must not exceed 100 characters.'
      );
      return;
    }

    setIsSavingName(true);
    try {
      const result = await updateProfileName(normalized);
      updateUser(result.user);
      setNameInput(result.user.displayName ?? result.user.display_name ?? normalized);
      setIsEditingName(false);
      setNameSuccess(
        isRtl ? 'تم حفظ الاسم بنجاح وتحديث ملفك الشخصي.' : 'Your display name has been saved.'
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : isRtl
            ? 'تعذر حفظ الاسم حالياً. يرجى المحاولة مرة أخرى.'
            : 'Failed to update display name. Please try again.';
      setNameError(msg);
    } finally {
      setIsSavingName(false);
    }
  };

  const handleSelectAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarError(null);
    setAvatarSuccess(null);

    const validation = validateAvatarFile(file, isRtl);
    if (!validation.valid) {
      setAvatarError(validation.error);
      e.target.value = '';
      return;
    }

    if (previewAvatarUrl) {
      URL.revokeObjectURL(previewAvatarUrl);
    }

    const nextPreview = URL.createObjectURL(file);
    setPendingAvatarFile(file);
    setPreviewAvatarUrl(nextPreview);
  };

  const handleCancelAvatarSelection = () => {
    if (previewAvatarUrl) {
      URL.revokeObjectURL(previewAvatarUrl);
    }
    setPendingAvatarFile(null);
    setPreviewAvatarUrl(null);
    setAvatarError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadAvatar = async () => {
    if (!pendingAvatarFile || isUploadingAvatar) return;

    setAvatarError(null);
    setAvatarSuccess(null);
    setIsUploadingAvatar(true);

    try {
      const result = await uploadProfileAvatar(pendingAvatarFile);
      updateUser(result.user);
      if (previewAvatarUrl) {
        URL.revokeObjectURL(previewAvatarUrl);
      }
      setPendingAvatarFile(null);
      setPreviewAvatarUrl(null);
      setAvatarLoadError(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setAvatarSuccess(
        isRtl
          ? 'تم تحديث صورة الملف الشخصي وحفظها بنجاح.'
          : 'Your profile photo has been uploaded and saved.'
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : isRtl
            ? 'تعذر رفع الصورة حالياً. يرجى المحاولة مرة أخرى.'
            : 'Failed to upload profile photo. Please try again.';
      setAvatarError(msg);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleToggleTheme = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    toggleTheme();
    if (token && user) {
      void updateUserSettings({ preferred_theme: nextTheme })
        .then((res) => {
          if (res?.user) updateUser(res.user);
        })
        .catch(() => {});
    }
  };

  const toggleLanguage = () => {
    const nextLocale = locale === 'ar' ? 'en' : 'ar';
    if (token && user) {
      void updateUserSettings({ preferred_locale: nextLocale })
        .then((res) => {
          if (res?.user) updateUser(res.user);
        })
        .catch(() => {});
    }
    saveScrollForLocaleSwitch();
    router.replace(pathname, { locale: nextLocale, scroll: false });
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      window.location.href = `/${locale}/auth/login?logged_out=1`;
    }
  };

  const handleOpenTicketsDrawer = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('knzin:open-tickets-drawer'));
    }
  };

  return (
    <main
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-[calc(100dvh-4rem)] bg-background text-content-primary py-8 sm:py-12 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="space-y-1.5">
          <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-bold text-primary">
            {isRtl ? 'إدارة الحساب الشخصي' : 'Personal Account Management'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-content-primary tracking-tight">
            {isRtl ? 'حسابي في كَنزين' : 'My KNZiN Profile'}
          </h1>
          <p className="text-xs sm:text-sm text-content-secondary">
            {isRtl
              ? 'إدارة اسمك المعروض وصورة ملفك الشخصي وبيانات هويتك المسجلة.'
              : 'Manage your displayed name, profile photo, and registered account identity.'}
          </p>
        </div>

        {/* Profile Management Card */}
        <section className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-6 shadow-xs">
          {isLoading ? (
            <div className="flex items-center gap-3 py-6 text-content-muted text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>{tCommon('loading')}</span>
            </div>
          ) : user ? (
            <div className="space-y-6">
              {/* 1. Profile Photo & Identity Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-border-subtle">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="relative w-20 h-20 rounded-2xl bg-surface-secondary border border-border-subtle flex items-center justify-center text-2xl font-black text-content-primary shrink-0 overflow-hidden">
                    {activeAvatarSrc ? (
                      <img
                        src={activeAvatarSrc}
                        alt={savedDisplayName || user.email}
                        onError={() => setAvatarLoadError(true)}
                        data-testid="profile-avatar-img"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span data-testid="profile-avatar-fallback">
                        {(savedDisplayName || user.email).charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2
                        data-testid="profile-current-display-name"
                        className="text-base sm:text-lg font-bold text-content-primary truncate"
                      >
                        {savedDisplayName || user.email.split('@')[0]}
                      </h2>
                      <span className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isAdmin
                            ? isRtl
                              ? 'مشرف النظام'
                              : 'Administrator'
                            : isRtl
                              ? 'متدرب معتمد'
                              : 'Verified Learner'}
                        </span>
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-content-secondary truncate">
                      <bdi dir="ltr">{user.email}</bdi>
                    </p>
                    <p className="text-[11px] text-content-muted">
                      {isRtl
                        ? 'الصيغ المدعومة: JPG, PNG, WebP, GIF (بحد أقصى 10 ميجابايت)'
                        : 'Supported formats: JPG, PNG, WebP, GIF (max 10 MB)'}
                    </p>
                  </div>
                </div>

                {/* Photo Upload Trigger / Pending Confirm Actions */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <input
                    ref={fileInputRef}
                    id="profile-avatar-input"
                    data-testid="profile-avatar-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleSelectAvatarChange}
                    className="sr-only"
                    aria-label={isRtl ? 'اختيار صورة الملف الشخصي' : 'Choose profile photo'}
                  />

                  {!pendingAvatarFile ? (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingAvatar}
                      data-testid="profile-select-avatar-btn"
                      className="min-h-11 px-4 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-xs font-bold text-content-primary transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Camera className="w-4 h-4 text-primary shrink-0" />
                      <span>
                        {resolvedSavedAvatar
                          ? isRtl
                            ? 'تغيير الصورة'
                            : 'Change Photo'
                          : isRtl
                            ? 'رفع صورة شخصية'
                            : 'Upload Photo'}
                      </span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={handleUploadAvatar}
                        disabled={isUploadingAvatar}
                        data-testid="profile-save-avatar-btn"
                        className="min-h-11 flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {isUploadingAvatar ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <Save className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {isUploadingAvatar
                            ? isRtl
                              ? 'جارٍ الحفظ...'
                              : 'Uploading...'
                            : isRtl
                              ? 'حفظ الصورة'
                              : 'Save Photo'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelAvatarSelection}
                        disabled={isUploadingAvatar}
                        data-testid="profile-cancel-avatar-btn"
                        className="min-h-11 px-3.5 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-xs font-semibold text-content-secondary transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <X className="w-4 h-4 shrink-0" />
                        <span>{tCommon('cancel')}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Avatar feedback banners */}
              {avatarError && (
                <div
                  role="alert"
                  data-testid="profile-avatar-error"
                  className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-semibold text-red-600 dark:text-red-400"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{avatarError}</span>
                </div>
              )}

              {avatarSuccess && (
                <div
                  role="status"
                  data-testid="profile-avatar-success"
                  className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-600 dark:text-emerald-400"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{avatarSuccess}</span>
                </div>
              )}

              {/* 2. Editable Display Name Section */}
              <div className="space-y-3 pb-6 border-b border-border-subtle">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <label
                      htmlFor="profile-display-name-input"
                      className="block text-xs font-bold text-content-primary"
                    >
                      {isRtl ? 'الاسم المعروض' : 'Display Name'}
                    </label>
                    <p className="text-[11px] text-content-muted mt-0.5">
                      {isRtl
                        ? 'الاسم الذي يظهر في حسابك الشخصي وقائمة التنقل العلوية.'
                        : 'The name shown on your profile and in the navigation menu.'}
                    </p>
                  </div>

                  {!isEditingName && (
                    <button
                      type="button"
                      onClick={handleStartEditName}
                      data-testid="profile-edit-name-btn"
                      className="min-h-10 px-3.5 py-2 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-xs font-bold text-content-primary transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>{tCommon('edit')}</span>
                    </button>
                  )}
                </div>

                {isEditingName ? (
                  <form onSubmit={handleSaveName} className="space-y-3" noValidate>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        id="profile-display-name-input"
                        data-testid="profile-display-name-input"
                        type="text"
                        value={nameInput}
                        onChange={(e) => {
                          setNameInput(e.target.value);
                          if (nameError) setNameError(null);
                        }}
                        disabled={isSavingName}
                        maxLength={100}
                        placeholder={
                          isRtl ? 'أدخل اسمك المعروض (2 - 100 حرف)' : 'Enter your display name (2–100 chars)'
                        }
                        className="min-h-11 flex-1 px-3.5 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-sm font-semibold text-content-primary placeholder:text-content-muted focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="submit"
                          disabled={isSavingName}
                          data-testid="profile-save-name-btn"
                          className="min-h-11 flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {isSavingName ? (
                            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          ) : (
                            <Save className="w-4 h-4 shrink-0" />
                          )}
                          <span>
                            {isSavingName
                              ? isRtl
                                ? 'جارٍ الحفظ...'
                                : 'Saving...'
                              : tCommon('save')}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelEditName}
                          disabled={isSavingName}
                          data-testid="profile-cancel-name-btn"
                          className="min-h-11 px-3.5 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle text-xs font-semibold text-content-secondary transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          <X className="w-4 h-4 shrink-0" />
                          <span>{tCommon('cancel')}</span>
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-surface-secondary/60 border border-border-subtle text-sm font-semibold text-content-primary truncate">
                    {savedDisplayName || user.email.split('@')[0]}
                  </div>
                )}

                {nameError && (
                  <div
                    role="alert"
                    data-testid="profile-name-error"
                    className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-semibold text-red-600 dark:text-red-400"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{nameError}</span>
                  </div>
                )}

                {nameSuccess && (
                  <div
                    role="status"
                    data-testid="profile-name-success"
                    className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-600 dark:text-emerald-400"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{nameSuccess}</span>
                  </div>
                )}
              </div>

              {/* 3. Read-Only Account Identity Details (Registered Email) */}
              <div className="p-3.5 rounded-xl bg-surface-secondary/50 border border-border-subtle space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-content-muted">
                  <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>{isRtl ? 'البريد الإلكتروني المسجل' : 'Registered Email'}</span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-content-primary truncate">
                  <bdi dir="ltr">{user.email}</bdi>
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-surface-secondary border border-border-subtle flex items-center justify-center text-content-muted shrink-0">
                  <UserIcon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-content-primary">
                    {isRtl ? 'تصفح كزائر' : 'Browsing as Guest'}
                  </h2>
                  <p className="text-xs text-content-secondary">
                    {isRtl
                      ? 'سجّل الدخول لإدارة اسمك المعروض وصورة ملفك الشخصي وبيانات حسابك.'
                      : 'Sign in to manage your display name, profile photo, and account details.'}
                  </p>
                </div>
              </div>
              <Link
                href="/auth/login"
                className="min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>{isRtl ? 'تسجيل الدخول / حساب جديد' : 'Sign In / Register'}</span>
              </Link>
            </div>
          )}
        </section>

        {/* Authenticated-Only Compact 2-Card Row: My Tickets (TicketLedgerDrawer) & 40% Partners (/affiliate) — Desktop only (>= 1024px); on mobile these live in "More" */}
        {user && (
          <section
            data-testid="profile-authenticated-quick-cards"
            aria-label={isRtl ? 'التذاكر وبوابة الشركاء' : 'Tickets and Partner Portal'}
            className="hidden lg:grid lg:grid-cols-2 gap-3.5"
          >
            {/* Card 1: Promotional Draw Tickets — opens TicketLedgerDrawer bottom sheet */}
            <button
              type="button"
              onClick={handleOpenTicketsDrawer}
              data-testid="profile-tickets-drawer-btn"
              className="w-full p-4 rounded-2xl bg-surface hover:bg-surface-secondary/80 border border-border-subtle shadow-xs flex items-center justify-between gap-3 text-start transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-center shrink-0 text-accent">
                  <Ticket className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                      {tCommon('tickets')}
                    </span>
                    <span className="inline-flex items-center bg-transparent border-0 p-0 text-xs font-extrabold text-accent tabular-nums">
                      <bdi dir="ltr">({totalTickets})</bdi>
                    </span>
                  </div>
                  <p className="text-xs text-content-muted truncate mt-0.5">
                    {isRtl
                      ? 'استعرض أرقام تذاكرك والسحوبات النشطة'
                      : 'View your ticket serials & active draws'}
                  </p>
                </div>
              </div>
              <ChevronIcon className="w-4 h-4 text-content-muted group-hover:text-primary transition-colors shrink-0" />
            </button>

            {/* Card 2: 40% Partners Portal (/affiliate) */}
            <Link
              href="/affiliate"
              data-testid="profile-affiliate-partner-link"
              className="w-full p-4 rounded-2xl bg-surface hover:bg-surface-secondary/80 border border-border-subtle shadow-xs flex items-center justify-between gap-3 text-start transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-center shrink-0 text-emerald-500">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                    {tNav('referral')}
                  </div>
                  <p className="text-xs text-content-muted truncate mt-0.5">
                    {isRtl
                      ? 'بوابة الشركاء ورابط الإحالة والمحفظة'
                      : 'Partner portal, referral link & wallet'}
                  </p>
                </div>
              </div>
              <ChevronIcon className="w-4 h-4 text-content-muted group-hover:text-primary transition-colors shrink-0" />
            </Link>
          </section>
        )}

        {/* Admin Dashboard Link (Shown only when user is authenticated as an admin) */}
        {user && isAdmin && (
          <section className="rounded-2xl bg-surface border border-border-subtle p-1.5 shadow-xs">
            <Link
              href="/admin"
              data-testid="profile-admin-dashboard-link"
              className="flex items-center justify-between p-4 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border-subtle transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-surface border border-border-subtle flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5 text-brand-gold" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors truncate">
                    {isRtl ? 'لوحة التحكم الإدارية والمالية' : 'Admin & Financial Command Center'}
                  </div>
                  <div className="text-xs text-content-muted truncate">
                    {isRtl
                      ? 'إدارة السحوبات، الأرباح، المسوقين، والدورات'
                      : 'Manage draws, financial analytics, affiliates & courses'}
                  </div>
                </div>
              </div>
              <ChevronIcon className="w-4 h-4 text-content-muted shrink-0" />
            </Link>
          </section>
        )}

        {/* Standalone PWA Install Card (Visible when not installed / not in standalone mode) */}
        {!isStandalone && (
          <section className="rounded-2xl bg-surface border border-border-subtle p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-surface-secondary border border-border-subtle flex items-center justify-center shrink-0 text-primary">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-content-primary">
                  {tPwa('installTitle')}
                </h2>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {tPwa('installSubtitle')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void triggerInstall()}
              data-testid="profile-install-pwa-btn"
              className="min-h-11 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold transition-colors shrink-0 cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Smartphone className="w-4 h-4" />
              <span>{tPwa('installCta')}</span>
            </button>
          </section>
        )}

        {/* Preferences (Theme & Language on Desktop >= 1024px) + Logout (Mobile & Desktop) */}
        <section
          className={`rounded-2xl bg-surface border border-border-subtle space-y-1 p-1.5 overflow-hidden shadow-xs ${
            user ? 'block' : 'hidden lg:block'
          }`}
        >
          <button
            type="button"
            onClick={handleToggleTheme}
            data-testid="profile-theme-toggle-btn"
            className="hidden lg:flex w-full items-center justify-between px-5 py-4 hover:bg-surface-secondary/70 rounded-xl transition-colors cursor-pointer text-start"
          >
            <div className="flex items-center gap-3">
              {isDark ? (
                <Sun className="w-5 h-5 text-accent" />
              ) : (
                <Moon className="w-5 h-5 text-blue-500" />
              )}
              <div>
                <div className="text-sm font-bold text-content-primary">{tNav('theme')}</div>
                <div className="text-xs text-content-muted">
                  {isRtl ? 'التبديل بين الوضع الفاتح والداكن' : 'Switch between light and dark mode'}
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-content-secondary bg-surface-secondary px-3 py-1 rounded-lg border border-border-subtle">
              {isDark ? tNav('themeDark') : tNav('themeLight')}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleLanguage}
            data-testid="profile-language-toggle-btn"
            className="hidden lg:flex w-full items-center justify-between px-5 py-4 hover:bg-surface-secondary/70 rounded-xl transition-colors cursor-pointer text-start"
          >
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-primary" />
              <div>
                <div className="text-sm font-bold text-content-primary">{tNav('language')}</div>
                <div className="text-xs text-content-muted">
                  {isRtl ? 'تغيير لغة واجهة المنصة' : 'Switch interface language'}
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-content-secondary bg-surface-secondary px-3 py-1 rounded-lg border border-border-subtle">
              {locale === 'ar' ? 'English' : 'العربية'}
            </span>
          </button>

          {user && (
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleLogout}
              data-testid="profile-logout-btn"
              className="w-full flex items-center justify-between px-5 py-4 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors cursor-pointer text-start disabled:opacity-60"
            >
              <div className="flex items-center gap-3">
                {isLoggingOut ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <LogOut className="w-5 h-5" />
                )}
                <span className="text-sm font-bold">
                  {isLoggingOut ? tNav('loggingOut') : tNav('logout')}
                </span>
              </div>
              <ChevronIcon className="w-4 h-4 opacity-70" />
            </button>
          )}
        </section>
      </div>
    </main>
  );
}
