'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { UserItem, isProtectedOwnerUser } from '@/hooks/admin/useAdminUsers';
import { AdminCapability } from '@/types/admin';
import { ReasonDialog } from './ReasonDialog';
import { useAdminFeedback } from './AdminFeedbackContext';
import { Shield, ShieldAlert, X, Plus, Trash2, Lock, Sparkles } from 'lucide-react';

const ALL_CAPABILITIES: { key: AdminCapability; labelAr: string; labelEn: string; descAr: string; descEn: string }[] = [
  {
    key: 'manage_admin_capabilities',
    labelAr: 'إدارة الصلاحيات والمشرفين',
    labelEn: 'Manage Admin Capabilities',
    descAr: 'منح أو سحب الصلاحيات الإدارية للمستخدمين والاطلاع على سجل التدقيق.',
    descEn: 'Grant or revoke administrative capabilities and access audit logs.',
  },
  {
    key: 'manage_platform_settings',
    labelAr: 'إعدادات المنصة والسحوبات',
    labelEn: 'Platform Settings & Draws',
    descAr: 'تعديل نسبة العمولة، وإدارة السحوبات والجوائز والتذاكر الترويجية.',
    descEn: 'Configure commission rates, draw schedules, prizes, and awards.',
  },
  {
    key: 'adjudicate_affiliate_coprize',
    labelAr: 'البت في جوائز الشركاء (40%)',
    labelEn: 'Adjudicate Co-Prizes',
    descAr: 'الموافقة على صرف أو إلغاء حصة المسوق (40%) من الجائزة الكبرى.',
    descEn: 'Release or revoke marketing pool co-prizes for referred grand prize winners.',
  },
  {
    key: 'settle_affiliate_payout',
    labelAr: 'تسوية طلبات السحب',
    labelEn: 'Settle Affiliate Payouts',
    descAr: 'تنفيذ وتأكيد حوالات الأرباح برقم MTCN ووصل التحويل، أو رفضها.',
    descEn: 'Settle affiliate payouts with MTCN reference & receipt, or reject.',
  },
  {
    key: 'issue_kyc_approval',
    labelAr: 'إصدار موافقة هوية الفائز (KYC)',
    labelEn: 'Issue Winner KYC Approval',
    descAr: 'فحص وتوثيق الهوية الوطنية العراقية للفائز بالجائزة الكبرى.',
    descEn: 'Verify and approve National ID of winning tickets.',
  },
  {
    key: 'issue_draw_audit_approval',
    labelAr: 'إصدار موافقة نزاهة السحب',
    labelEn: 'Issue Draw Integrity Audit',
    descAr: 'تدقيق واشتمال الالتزام التشفيري المسبق وسلامة عملية السحب.',
    descEn: 'Audit cryptographic commitment compliance for draw execution.',
  },
];

interface CapabilityManagerProps {
  user: UserItem;
  currentUserId?: string | number;
  onToggleInfluencer?: () => Promise<any> | void;
  isTogglingInfluencer?: boolean;
  onGrant: (capability: string, justification?: string) => Promise<any>;
  onRevoke: (capability: string, reason: string) => Promise<any>;
  onClose: () => void;
}

export function CapabilityManager({
  user,
  currentUserId,
  onToggleInfluencer,
  isTogglingInfluencer = false,
  onGrant,
  onRevoke,
  onClose,
}: CapabilityManagerProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();

  const [revokingCap, setRevokingCap] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isSelf = currentUserId === user.id || (!!currentUserId && String(currentUserId) === String(user.id));
  const isProtectedOwner = isProtectedOwnerUser(user);
  const isLockedTarget = isSelf || isProtectedOwner;

  const handleGrant = async (capKey: string) => {
    if (isLockedTarget) return;
    try {
      setIsLoading(true);
      await onGrant(capKey);
      showSuccess(
        isAr ? 'تم منح الصلاحية بنجاح.' : 'Capability granted successfully.',
        isAr ? 'تم تحديث الصلاحيات' : 'Capabilities Updated'
      );
    } catch (err: any) {
      showError(err?.message || (isAr ? 'فشل منح الصلاحية.' : 'Failed to grant capability.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRevokeConfirm = async (reason: string) => {
    if (!revokingCap || isLockedTarget) return;
    try {
      setIsLoading(true);
      await onRevoke(revokingCap, reason);
      setRevokingCap(null);
      showSuccess(
        isAr ? 'تم سحب الصلاحية بنجاح وتوثيق السبب في السجل.' : 'Capability revoked successfully and reason logged.',
        isAr ? 'تم سحب الصلاحية' : 'Capability Revoked'
      );
    } catch (err: any) {
      showError(err?.message || (isAr ? 'فشل سحب الصلاحية.' : 'Failed to revoke capability.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-card border border-border-subtle rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-bold text-content-primary">
                {isAr ? 'إدارة الصلاحيات الإدارية' : 'Manage Administrative Capabilities'}
              </h3>
            </div>
            <p className="text-xs text-content-secondary mt-1">
              {user.email} <span className="font-mono text-primary">({user.learner_code})</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl border border-border-subtle text-content-secondary hover:text-content-primary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isProtectedOwner ? (
          <div className="p-3.5 rounded-xl bg-surface-secondary text-content-secondary text-xs flex items-center gap-2">
            <Lock className="w-4 h-4 text-primary shrink-0" />
            <span>
              {isAr
                ? 'حساب المالك الأساسي للمنصة محمي بشكل دائم ولا يمكن لأي مشرف تعديل أو سحب صلاحياته.'
                : 'Protected System Owner invariant: This account and its capabilities are permanently locked and cannot be revoked.'}
            </span>
          </div>
        ) : isSelf ? (
          <div className="p-3.5 rounded-xl bg-surface-secondary text-content-secondary text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              {isAr
                ? 'لا يمكنك منح أو تعديل صلاحيات حسابك الخاص لحماية نزاهة المنظومة.'
                : 'Anti-self-elevation invariant: You cannot modify your own administrative capabilities.'}
            </span>
          </div>
        ) : null}

        {/* Influencer Marketing & Full Course Exploration Permission */}
        {onToggleInfluencer && !isProtectedOwner && (
          <div
            data-testid="capability-manager-influencer-card"
            className="p-4 rounded-2xl bg-brand-gold/10 border border-brand-gold/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-gold shrink-0" />
                <span className="text-sm font-extrabold text-brand-gold">
                  {isAr
                    ? 'صلاحية المؤثر والمسوّق (Influencer Explorer Access)'
                    : 'Influencer Explorer Access (All Courses Unlocked)'}
                </span>
              </div>
              <p className="text-xs text-content-secondary leading-relaxed">
                {isAr
                  ? 'يمنح هذا المستخدم صلاحية الدخول واستكشاف أي دورة وأي جزء في المنصة مجاناً ليتمكن من معاينتها وتسويقها لمتابعيه مع الحصول على عمولة الشريك 40%.'
                  : 'Grants this user permission to explore and enter any course and part on the platform for free so they can feature it to their followers with 40% partner commission.'}
              </p>
            </div>
            <button
              type="button"
              disabled={isTogglingInfluencer}
              onClick={() => void onToggleInfluencer()}
              data-testid="capability-manager-toggle-influencer-btn"
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all shrink-0 cursor-pointer ${
                user.is_influencer
                  ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30'
                  : 'bg-brand-gold hover:bg-amber-400 text-slate-950'
              }`}
            >
              {user.is_influencer
                ? isAr
                  ? 'إلغاء صلاحية المؤثر'
                  : 'Revoke Influencer'
                : isAr
                  ? 'منح صلاحية مؤثر'
                  : 'Grant Influencer Access'}
            </button>
          </div>
        )}

        {/* Admin Google Auth & Profile Security Questions Remake Status Banner */}
        <div className="p-3.5 rounded-xl bg-surface-secondary border border-border-subtle text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold text-content-primary">
              {isAr
                ? 'مصادقة Google والأسئلة الأمنية في الملف الشخصي'
                : 'Profile Google Auth & Security Questions Permission'}
            </span>
            <span className="font-bold text-emerald-500">
              {isAr
                ? `الأسئلة الأمنية: ${user.security_questions_count ?? 0}/3`
                : `Security Questions: ${user.security_questions_count ?? 0}/3`}
            </span>
          </div>
          <p className="text-[11px] text-content-secondary leading-relaxed">
            {isAr
              ? 'يُمنح كل مشرف تلقائياً ميزة الدخول عبر Google وصلاحية إعداد أو إعادة تعيين أسئلته الأمنية الثلاثة من ملفه الشخصي (/profile) بعد تأكيد رمز البريد الإلكتروني.'
              : 'Every admin automatically receives Google Sign-In in their profile and permission to set up or remake their 3 security questions from /profile via email OTP confirmation.'}
          </p>
        </div>

        {/* Capabilities Grid */}
        <div className="space-y-2.5 max-h-[60vh] overflow-y-auto px-1">
          {ALL_CAPABILITIES.map((cap) => {
            const userCaps = user.capabilities || user.active_capabilities || [];
            const hasCap = isProtectedOwner || userCaps.includes(cap.key);

            return (
              <div
                key={cap.key}
                className={`p-4 rounded-2xl transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                  hasCap
                    ? 'bg-surface-secondary border border-border-subtle'
                    : 'bg-surface-secondary/50'
                }`}
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-content-primary">
                      {isAr ? cap.labelAr : cap.labelEn}
                    </span>
                    <span className="font-mono text-[10px] text-content-muted break-all">({cap.key})</span>
                  </div>
                  <p className="text-xs text-content-secondary leading-relaxed">
                    {isAr ? cap.descAr : cap.descEn}
                  </p>
                </div>

                <div className="shrink-0 self-end sm:self-start pt-1">
                  {isProtectedOwner ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface text-content-muted text-xs font-bold select-none">
                      <Lock className="w-3.5 h-3.5 text-primary" />
                      <span>{isAr ? 'محمي' : 'Protected'}</span>
                    </span>
                  ) : hasCap ? (
                    <button
                      type="button"
                      disabled={isLockedTarget || isLoading}
                      onClick={() => setRevokingCap(cap.key)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-border-subtle text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      data-testid={`revoke-cap-${cap.key}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'سحب' : 'Revoke'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isLockedTarget || isLoading}
                      onClick={() => handleGrant(cap.key)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      data-testid={`grant-cap-${cap.key}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAr ? 'منح' : 'Grant'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Revoke Reason Dialog */}
        <ReasonDialog
          isOpen={!!revokingCap && !isProtectedOwner}
          title={isAr ? 'سحب الصلاحية الإدارية' : 'Revoke Administrative Capability'}
          description={
            isAr
              ? `سيتم سحب الصلاحية ${revokingCap} فورياً من المستخدم ${user.email}. كتابة تبرير السحب إلزامي للرقابة.`
              : `Capability ${revokingCap} will be revoked from ${user.email}. Justification is mandatory for audit.`
          }
          placeholder={isAr ? 'اكتب سبب سحب الصلاحية...' : 'Specify revocation reason...'}
          isLoading={isLoading}
          onConfirm={handleRevokeConfirm}
          onClose={() => setRevokingCap(null)}
        />
      </div>
    </div>
  );
}
