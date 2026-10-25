'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from 'next-intl';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, ShieldCheck, Bell, Mail, Smartphone, Loader2, Check } from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
  normalizeNotificationPreferences,
} from '@/lib/api/notifications';
import { NotificationPreferences } from '@/types/notification';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';

interface NotificationPreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CategoryKey =
  | 'course_announcements'
  | 'course_updates'
  | 'prize_draw_promotions'
  | 'admin_broadcasts';

export function NotificationPreferencesModal({
  isOpen,
  onClose,
}: NotificationPreferencesModalProps) {
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const queryClient = useQueryClient();
  const { shouldRender, dataState } = useAnimatedPresence(isOpen, 180);

  const [userEdits, setUserEdits] = useState<Partial<NotificationPreferences>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', 'preferences'],
    queryFn: fetchNotificationPreferences,
    enabled: isOpen,
  });

  const persistedPrefs = normalizeNotificationPreferences(data);

  const formState: NotificationPreferences = {
    ...persistedPrefs,
    ...userEdits,
  };

  const handleClose = () => {
    setUserEdits({});
    onClose();
  };

  const updateMutation = useMutation({
    mutationFn: (updated: Partial<NotificationPreferences>) =>
      updateNotificationPreferences(updated),
    onSuccess: async (savedPrefs) => {
      await queryClient.cancelQueries({ queryKey: ['notifications', 'preferences'] });
      queryClient.setQueryData(['notifications', 'preferences'], savedPrefs);
      setUserEdits({});
      onClose();
    },
    onError: () => {
      toast.error(
        isRtl
          ? 'تعذّر حفظ تفضيلات الإشعارات. يرجى المحاولة مرة أخرى.'
          : 'Failed to save notification preferences. Please try again.'
      );
    },
  });

  useEffect(() => {
    if (!isOpen) {
      setUserEdits({});
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!shouldRender) return null;

  const handleMasterToggle = (cat: CategoryKey) => {
    const inAppKey = `${cat}_in_app` as keyof NotificationPreferences;
    const emailKey = `${cat}_email` as keyof NotificationPreferences;
    const currentMaster = Boolean(formState[cat]);
    const nextVal = !currentMaster;

    setUserEdits((prev) => ({
      ...prev,
      [cat]: nextVal,
      [inAppKey]: nextVal,
      [emailKey]: nextVal,
    }));
  };

  const handleChannelToggle = (cat: CategoryKey, channel: 'in_app' | 'email') => {
    const inAppKey = `${cat}_in_app` as keyof NotificationPreferences;
    const emailKey = `${cat}_email` as keyof NotificationPreferences;

    const currentInApp = Boolean(formState[inAppKey] ?? formState[cat] ?? true);
    const currentEmail = Boolean(formState[emailKey] ?? formState[cat] ?? true);

    const nextInApp = channel === 'in_app' ? !currentInApp : currentInApp;
    const nextEmail = channel === 'email' ? !currentEmail : currentEmail;

    setUserEdits((prev) => ({
      ...prev,
      [inAppKey]: nextInApp,
      [emailKey]: nextEmail,
      [cat]: nextInApp || nextEmail,
    }));
  };

  const handleSave = () => {
    updateMutation.mutate({
      course_announcements: Boolean(formState.course_announcements),
      course_updates: Boolean(formState.course_updates ?? true),
      prize_draw_promotions: Boolean(formState.prize_draw_promotions),
      admin_broadcasts: Boolean(formState.admin_broadcasts),
      course_announcements_in_app: Boolean(formState.course_announcements_in_app ?? formState.course_announcements),
      course_announcements_email: Boolean(formState.course_announcements_email ?? formState.course_announcements),
      course_updates_in_app: Boolean(formState.course_updates_in_app ?? formState.course_updates ?? true),
      course_updates_email: Boolean(formState.course_updates_email ?? formState.course_updates ?? true),
      prize_draw_promotions_in_app: Boolean(formState.prize_draw_promotions_in_app ?? formState.prize_draw_promotions),
      prize_draw_promotions_email: Boolean(formState.prize_draw_promotions_email ?? formState.prize_draw_promotions),
      admin_broadcasts_in_app: Boolean(formState.admin_broadcasts_in_app ?? formState.admin_broadcasts),
      admin_broadcasts_email: Boolean(formState.admin_broadcasts_email ?? formState.admin_broadcasts),
    });
  };

  const categories: Array<{
    key: CategoryKey;
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
  }> = [
    {
      key: 'course_announcements',
      titleAr: 'إعلانات الدورات التعليمية الجديدة',
      titleEn: 'New Course Announcements',
      descAr: 'تنبيهات فورية عند إطلاق برامج مهنية ودورات جديدة.',
      descEn: 'Alerts when new vocational courses and learning tracks launch.',
    },
    {
      key: 'course_updates',
      titleAr: 'تحديثات محتوى الدورات وتذكيرات التعلم',
      titleEn: 'Course Content Updates & Study Reminders',
      descAr: 'إشعارات عند إضافة دروس أو ملفات صوتية/فيديو/PDF جديدة وتذكيرات متابعة الدراسة.',
      descEn: 'Alerts when new lessons, audio, video, or PDFs are added and study progress reminders.',
    },
    {
      key: 'prize_draw_promotions',
      titleAr: 'عروض الجوائز وسحوبات الحظ',
      titleEn: 'Prize & Draw Announcements',
      descAr: 'إشعارات بإطلاق جوائز كبرى جديدة وتنبيهات العد التنازلي للسحوبات.',
      descEn: 'Alerts for marquee prizes and scheduled draw countdown broadcasts.',
    },
    {
      key: 'admin_broadcasts',
      titleAr: 'تحديثات المنصة العامة',
      titleEn: 'General Platform Broadcasts',
      descAr: 'الرسائل الترويجية والتحديثات الشاملة الصادرة من الإدارة.',
      descEn: 'Platform-wide announcements and promotional messages.',
    },
  ];

  const modalContent = (
    <div data-state={dataState} className="fixed inset-0 z-[260] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        data-slot="dialog-overlay"
        data-state={dataState}
        className="fixed inset-0 bg-black/55 backdrop-blur-xs data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        data-slot="dialog-content"
        data-state={dataState}
        className="relative z-10 w-full max-w-lg max-h-[90dvh] flex flex-col bg-surface border border-border-subtle rounded-2xl shadow-2xl overflow-hidden text-content-primary data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[state=open]:slide-in-from-bottom-2 data-[state=closed]:slide-out-to-bottom-2 data-[state=open]:duration-200 data-[state=closed]:duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-border-subtle flex items-center justify-between bg-surface-secondary/40 shrink-0">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-sm sm:text-base">
              {isRtl ? 'تفضيلات الإشعارات والتسويق' : 'Notification & Marketing Preferences'}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-secondary transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 space-y-3.5 text-xs sm:text-sm overflow-y-auto">
          {isLoading ? (
            <div className="py-8 flex flex-col items-center justify-center text-content-muted">
              <Loader2 className="w-6 h-6 animate-spin text-primary mb-2" />
              <p>{isRtl ? 'جارٍ تحميل التفضيلات...' : 'Loading preferences...'}</p>
            </div>
          ) : (
            <>
              {/* Mandatory Transactional Notice (Option 13A & 13C) */}
              <div className="p-3 rounded-xl bg-surface-secondary text-content-secondary flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <p className="font-semibold text-content-primary mb-0.5">
                    {isRtl ? 'الإشعارات الإلزامية نشطة دائماً' : 'Mandatory Transactional Notices'}
                  </p>
                  <p>
                    {isRtl
                      ? 'تأكيدات الشراء، أرقام التذاكر الترويجية، وإشعارات الفوز تصلك دائماً لحماية حقوقك.'
                      : 'Order receipts, promotional ticket grants, and winner notifications are mandatory to protect your rights.'}
                  </p>
                </div>
              </div>

              {categories.map((cat) => {
                const inAppKey = `${cat.key}_in_app` as keyof NotificationPreferences;
                const emailKey = `${cat.key}_email` as keyof NotificationPreferences;
                const masterOn = Boolean(formState[cat.key] ?? true);
                const inAppOn = Boolean(formState[inAppKey] ?? masterOn);
                const emailOn = Boolean(formState[emailKey] ?? masterOn);

                return (
                  <div
                    key={cat.key}
                    className="p-3.5 rounded-xl border border-border-subtle bg-surface hover:bg-surface-secondary/30 transition-colors space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h4 className="font-semibold text-content-primary text-xs sm:text-sm">
                          {isRtl ? cat.titleAr : cat.titleEn}
                        </h4>
                        <p className="text-[11px] text-content-muted">
                          {isRtl ? cat.descAr : cat.descEn}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid={`pref-toggle-${cat.key}`}
                        onClick={() => handleMasterToggle(cat.key)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          masterOn ? 'bg-primary' : 'bg-surface-secondary'
                        }`}
                        role="switch"
                        aria-checked={masterOn}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                            masterOn ? (isRtl ? '-translate-x-4' : 'translate-x-4') : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Independent Channel Toggles: Inner (In-App) vs. Email */}
                    <div className="pt-2 border-t border-border-subtle/60 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-content-muted font-medium">
                        {isRtl ? 'قنوات الاستلام:' : 'Delivery Channels:'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          data-testid={`pref-toggle-${cat.key}_in_app`}
                          onClick={() => handleChannelToggle(cat.key, 'in_app')}
                          role="switch"
                          aria-checked={inAppOn}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                            inAppOn
                              ? 'bg-primary/10 border-primary/30 text-primary'
                              : 'bg-surface-secondary border-border-subtle text-content-muted'
                          }`}
                        >
                          <Smartphone className="w-3 h-3" />
                          <span>{isRtl ? 'إشعارات داخل التطبيق' : 'Inner (In-App)'}</span>
                        </button>

                        <button
                          type="button"
                          data-testid={`pref-toggle-${cat.key}_email`}
                          onClick={() => handleChannelToggle(cat.key, 'email')}
                          role="switch"
                          aria-checked={emailOn}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                            emailOn
                              ? 'bg-primary/10 border-primary/30 text-primary'
                              : 'bg-surface-secondary border-border-subtle text-content-muted'
                          }`}
                        >
                          <Mail className="w-3 h-3" />
                          <span>{isRtl ? 'البريد الإلكتروني' : 'Email'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-border-subtle flex items-center justify-end gap-2 bg-surface-secondary/40 shrink-0">
          <button
            type="button"
            data-testid="pref-cancel-btn"
            onClick={handleClose}
            className="px-3.5 py-1.5 rounded-lg border border-border-subtle text-xs font-semibold hover:bg-surface-secondary transition-colors cursor-pointer"
          >
            {isRtl ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            data-testid="pref-save-btn"
            onClick={handleSave}
            disabled={updateMutation.isPending || isLoading}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
          >
            {updateMutation.isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            <span>{isRtl ? 'حفظ التفضيلات' : 'Save Preferences'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }

  return modalContent;
}
