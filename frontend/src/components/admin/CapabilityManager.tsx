'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { UserItem, isProtectedOwnerUser, isPermanentAdminUser } from '@/hooks/admin/useAdminUsers';
import { AdminCapability } from '@/types/admin';
import { ReasonDialog } from './ReasonDialog';
import { ConfirmDialog } from './ConfirmDialog';
import { useAdminFeedback } from './AdminFeedbackContext';
import { Shield, ShieldAlert, X, Plus, Trash2, Lock, Crown, KeyRound } from 'lucide-react';

const ALL_CAPABILITIES: {
  key: AdminCapability;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  ownerOnly?: boolean;
}[] = [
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
    key: 'manage_payment_gateway',
    labelAr: 'إعداد بوابة الدفع Stripe',
    labelEn: 'Payment Gateway Setup (Stripe)',
    descAr: 'تحديث مفتاح بوابة الدفع Stripe أو إيقاف/استئناف المدفوعات بعد التحقق بالأسئلة الأمنية (يمنحها المالك الأساسي فقط).',
    descEn: 'Configure Stripe API credentials and pause/resume checkout payments behind Security Questions (Protected Owner grant only).',
    ownerOnly: true,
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
    descAr: 'فحص وتوثيق الهوية الوطنية للفائز بالجائزة الكبرى.',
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
  isCurrentUserOwner?: boolean;
  onToggleInfluencer?: () => Promise<any> | void;
  isTogglingInfluencer?: boolean;
  onUpdatePermanentAdmin?: (promote: boolean, reason?: string) => Promise<any>;
  isUpdatingPermanentAdmin?: boolean;
  onGrant: (capability: string, justification?: string) => Promise<any>;
  onRevoke: (capability: string, reason: string) => Promise<any>;
  onClose: () => void;
}

export function CapabilityManager({
  user,
  currentUserId,
  isCurrentUserOwner = false,
  onUpdatePermanentAdmin,
  isUpdatingPermanentAdmin = false,
  onGrant,
  onRevoke,
  onClose,
}: CapabilityManagerProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();

  const [revokingCap, setRevokingCap] = useState<string | null>(null);
  const [confirmPromotePermanent, setConfirmPromotePermanent] = useState(false);
  const [revokePermanentOpen, setRevokePermanentOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isSelf = currentUserId === user.id || (!!currentUserId && String(currentUserId) === String(user.id));
  const isProtectedOwner = isProtectedOwnerUser(user);
  const isPermanentAdmin = isPermanentAdminUser(user);
  const isLockedTarget = isSelf || isProtectedOwner || isPermanentAdmin;
  const isBusy = isLoading || isUpdatingPermanentAdmin;

  const handleGrant = async (capKey: string) => {
    if (isLockedTarget) return;
    if (capKey === 'manage_payment_gateway' && !isCurrentUserOwner) return;
    try {
      setIsLoading(true);
      await onGrant(capKey);
      showSuccess(
        isAr ? 'تم منح الصلاحية بنجاح.' : 'Capability granted successfully.',
        isAr ? 'تم تحديث الصلاحيات' : 'Capabilities Updated'
      );
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذّر منح الصلاحية.' : 'Failed to grant capability.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRevokeConfirm = async (reason: string) => {
    if (!revokingCap || isLockedTarget) return;
    if (revokingCap === 'manage_payment_gateway' && !isCurrentUserOwner) return;
    try {
      setIsLoading(true);
      await onRevoke(revokingCap, reason);
      setRevokingCap(null);
      showSuccess(
        isAr ? 'تم سحب الصلاحية بنجاح وتوثيق السبب في السجل.' : 'Capability revoked successfully and reason logged.',
        isAr ? 'تم سحب الصلاحية' : 'Capability Revoked'
      );
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذّر سحب الصلاحية.' : 'Failed to revoke capability.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePromotePermanentConfirm = async () => {
    if (!onUpdatePermanentAdmin || !isCurrentUserOwner || isSelf || isProtectedOwner) return;
    try {
      await onUpdatePermanentAdmin(true);
      setConfirmPromotePermanent(false);
      showSuccess(
        isAr
          ? `تمت ترقية ${user.email} إلى مشرف دائم محمي بكامل الصلاحيات التشغيلية وإعداد بوابة الدفع.`
          : `${user.email} has been promoted to a protected Permanent Admin with full operational capabilities and Payment Gateway access.`,
        isAr ? 'تم تفعيل المشرف الدائم' : 'Permanent Admin Activated'
      );
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذّر ترقية المستخدم إلى مشرف دائم.' : 'Failed to promote user to Permanent Admin.');
    }
  };

  const handleDemotePermanentConfirm = async (reason: string) => {
    if (!onUpdatePermanentAdmin || !isCurrentUserOwner || isSelf || isProtectedOwner) return;
    try {
      await onUpdatePermanentAdmin(false, reason);
      setRevokePermanentOpen(false);
      showSuccess(
        isAr
          ? `تم إلغاء صفة المشرف الدائم من ${user.email} وسحب الجلسات الإدارية النشطة فوراً.`
          : `Permanent Admin status revoked from ${user.email} and active admin sessions terminated immediately.`,
        isAr ? 'تم إلغاء المشرف الدائم' : 'Permanent Admin Revoked'
      );
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذّر إلغاء صفة المشرف الدائم.' : 'Failed to revoke Permanent Admin status.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-card border border-border-subtle rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-5">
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
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-border-subtle text-content-secondary hover:text-content-primary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isProtectedOwner ? (
          <div className="p-3.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-secondary text-xs flex items-center gap-2">
            <Lock className="w-4 h-4 text-primary shrink-0" />
            <span>
              {isAr
                ? 'حساب المالك الأساسي للمنصة محمي بشكل دائم ولا يمكن لأي مشرف تعديل أو سحب صلاحياته.'
                : 'Protected System Owner invariant: This account and its capabilities are permanently locked and cannot be revoked.'}
            </span>
          </div>
        ) : isPermanentAdmin && !isCurrentUserOwner ? (
          <div className="p-3.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-secondary text-xs flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              {isAr
                ? 'هذا الحساب مشرف دائم محمي ولا يمكن تعديل أو سحب صلاحياته إلا بواسطة مالك المنصة الأساسي فقط.'
                : 'Protected Permanent Admin invariant: Only the Founding Protected Owner can modify or revoke this account.'}
            </span>
          </div>
        ) : isSelf ? (
          <div className="p-3.5 rounded-xl bg-surface-secondary border border-border-subtle text-content-secondary text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              {isAr
                ? 'لا يمكنك منح أو تعديل صلاحيات حسابك الخاص لحماية نزاهة المنظومة.'
                : 'Anti-self-elevation invariant: You cannot modify your own administrative capabilities.'}
            </span>
          </div>
        ) : null}

        {/* Owner-Only Sovereign Permanent Admin Control */}
        {isCurrentUserOwner && !isSelf && !isProtectedOwner && onUpdatePermanentAdmin && (
          <div
            className="p-4 rounded-2xl bg-surface-secondary border border-border-subtle space-y-3"
            data-testid="owner-permanent-admin-panel"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="font-bold text-sm text-content-primary">
                    {isAr ? 'ترقية إلى مشرف دائم محمي (حصري للمالك)' : 'Permanent Admin Status (Owner Only)'}
                  </span>
                </div>
                <p className="text-xs text-content-secondary leading-relaxed">
                  {isPermanentAdmin
                    ? isAr
                      ? 'هذا الحساب مشرف دائم محمي ضد أي تعديل أو سحب من بقية المشرفين ويمتلك جميع الصلاحيات التشغيلية وإعداد بوابة الدفع. أنت وحدك تستطيع إلغاء هذه الصفة.'
                      : 'This account is protected from all other admins and holds all operational capabilities plus Payment Gateway access. Only you can revoke this status.'
                    : isAr
                      ? 'يمنح المستخدم جميع الصلاحيات الإدارية وإعداد بوابة الدفع ويحميه بالكامل من تعديل أو سحب صلاحياته من قِبل أي مشرف آخر (مع بقاء منح بوابة الدفع والترقية الدائمة حصراً لك).'
                      : 'Grants full operational capabilities + Payment Gateway setup and locks the account against modification by all other admins (while keeping delegation of Payment Gateway & Permanent Admin strictly exclusive to you).'}
                </p>
              </div>
              <div className="shrink-0 self-end sm:self-center">
                {isPermanentAdmin ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setRevokePermanentOpen(true)}
                    data-testid="revoke-permanent-admin-btn"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-11 rounded-xl bg-surface border border-border-subtle text-rose-500 hover:text-rose-400 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'إلغاء المشرف الدائم' : 'Revoke Permanent Admin'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setConfirmPromotePermanent(true)}
                    data-testid="promote-permanent-admin-btn"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                  >
                    <Crown className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'جعله مشرفاً دائماً' : 'Make Permanent Admin'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Admin Google Auth & Profile Security Questions Remake Status Banner */}
        <div className="p-3 rounded-xl bg-surface-secondary border border-border-subtle text-xs space-y-1">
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
        <div className="space-y-2 max-h-[48vh] overflow-y-auto px-0.5">
          {ALL_CAPABILITIES.map((cap) => {
            const userCaps = user.capabilities || user.active_capabilities || [];
            const hasCap = isProtectedOwner || isPermanentAdmin || userCaps.includes(cap.key);
            const isOwnerRestrictedCap = Boolean(cap.ownerOnly) && !isCurrentUserOwner;

            return (
              <div
                key={cap.key}
                data-testid={`capability-row-${cap.key}`}
                className={`p-3 rounded-xl transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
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
                    {cap.ownerOnly && (
                      <span className="inline-flex items-center bg-transparent border-0 p-0 text-[11px] font-bold text-amber-500">
                        {isAr ? 'حصري للمالك الأساسي' : 'Owner Grant Only'}
                      </span>
                    )}
                    <span className="font-mono text-[10px] text-content-muted break-all">({cap.key})</span>
                  </div>
                  <p className="text-xs text-content-secondary leading-relaxed">
                    {isAr ? cap.descAr : cap.descEn}
                  </p>
                </div>

                <div className="shrink-0 self-end sm:self-start pt-1">
                  {isProtectedOwner || isPermanentAdmin ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface text-content-muted text-xs font-bold select-none">
                      <Lock className="w-3.5 h-3.5 text-primary" />
                      <span>{isAr ? 'محمي دائم' : 'Protected'}</span>
                    </span>
                  ) : isOwnerRestrictedCap ? (
                    <span
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface text-content-muted text-xs font-bold select-none"
                      data-testid={`owner-only-lock-${cap.key}`}
                      title={
                        isAr
                          ? 'فقط المالك الأساسي للمنصة يستطيع منح أو سحب هذه الصلاحية'
                          : 'Only the Founding Protected Owner can grant or revoke this capability'
                      }
                    >
                      <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                      <span>{isAr ? 'للمالك فقط' : 'Owner Only'}</span>
                    </span>
                  ) : hasCap ? (
                    <button
                      type="button"
                      disabled={isLockedTarget || isBusy}
                      onClick={() => setRevokingCap(cap.key)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-elevated text-rose-500 border border-border-subtle text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      data-testid={`revoke-cap-${cap.key}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'سحب' : 'Revoke'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isLockedTarget || isBusy}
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

        {/* Revoke Individual Capability Reason Dialog */}
        <ReasonDialog
          isOpen={!!revokingCap && !isProtectedOwner && !isPermanentAdmin}
          title={isAr ? 'سحب الصلاحية الإدارية' : 'Revoke Administrative Capability'}
          description={
            isAr
              ? `سيتم سحب الصلاحية ${revokingCap} فورياً من المستخدم ${user.email}. كتابة تبرير السحب إلزامي للرقابة.`
              : `Capability ${revokingCap} will be revoked from ${user.email}. Justification is mandatory for audit.`
          }
          placeholder={isAr ? 'اكتب سبب سحب الصلاحية...' : 'Specify revocation reason...'}
          isLoading={isBusy}
          onConfirm={handleRevokeConfirm}
          onClose={() => setRevokingCap(null)}
        />

        {/* Owner-Only Confirm Promote Permanent Admin Dialog */}
        <ConfirmDialog
          isOpen={confirmPromotePermanent}
          title={isAr ? 'تأكيد الترقية إلى مشرف دائم محمي' : 'Confirm Promotion to Permanent Admin'}
          description={
            isAr
              ? `هل تريد ترقية الحساب (${user.email}) إلى مشرف دائم محمي؟ سيحصل على جميع الصلاحيات الإدارية وإعداد بوابة الدفع Stripe ولن يتمكن أي مشرف آخر من تعديل أو سحب صلاحياته، مع بقاء صلاحية ترقية المشرفين الدائمين ومنح بوابة الدفع حصراً لك.`
              : `Promote (${user.email}) to a Protected Permanent Admin? They will receive all operational admin capabilities and Stripe Payment Gateway access, protected against revocation by all other admins, while delegating Payment Gateway and Permanent Admin status remains strictly yours.`
          }
          confirmText={isAr ? 'تأكيد الترقية كمشرف دائم' : 'Confirm Make Permanent Admin'}
          isLoading={isUpdatingPermanentAdmin}
          onConfirm={() => void handlePromotePermanentConfirm()}
          onClose={() => setConfirmPromotePermanent(false)}
        />

        {/* Owner-Only Revoke Permanent Admin Reason Dialog */}
        <ReasonDialog
          isOpen={revokePermanentOpen}
          title={isAr ? 'إلغاء صفة المشرف الدائم المحمي' : 'Revoke Permanent Admin Status'}
          description={
            isAr
              ? `سيتم إلغاء صفة المشرف الدائم وسحب جميع الصلاحيات الإدارية وجلسات الدخول النشطة من (${user.email}) فوراً. كتابة السبب إلزامية للتدقيق.`
              : `Permanent Admin status, all active admin capabilities, and active admin sessions will be revoked from (${user.email}) immediately. An audit reason is required.`
          }
          placeholder={isAr ? 'اكتب سبب إلغاء المشرف الدائم...' : 'Specify reason for revoking Permanent Admin...'}
          isLoading={isUpdatingPermanentAdmin}
          onConfirm={handleDemotePermanentConfirm}
          onClose={() => setRevokePermanentOpen(false)}
        />
      </div>
    </div>
  );
}
