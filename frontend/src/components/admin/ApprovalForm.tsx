'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { useAdminApprovals } from '@/hooks/admin/useAdminApprovals';
import { useAdminSession } from '@/hooks/admin/useAdminSession';
import {
  useSlidingTabIndicator,
  AdminSlidingPill,
  AdminAnimatedContent,
} from '@/components/admin/AdminAnimatedTabs';
import { useAdminFeedback } from './AdminFeedbackContext';
import { getUserErrorMessage } from '@/lib/user-error';
import { ShieldCheck, UserCheck, Sparkles, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

interface ApprovalFormProps {
  onSuccess?: () => void;
}

export function ApprovalForm({ onSuccess }: ApprovalFormProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { can } = useAdminSession();
  const { showSuccess, showError } = useAdminFeedback();

  const canKyc = can('issue_kyc_approval');
  const canDrawAudit = can('issue_draw_audit_approval');

  const [activeTab, setActiveTab] = useState<'kyc' | 'draw_integrity'>(
    canKyc ? 'kyc' : 'draw_integrity'
  );
  const { trackRef: formTabRef, sliderMetrics: formTabSlider } =
    useSlidingTabIndicator<HTMLDivElement>(activeTab, isAr);

  const [userId, setUserId] = useState('');
  const [drawId, setDrawId] = useState('');
  const [status, setStatus] = useState<'valid' | 'rejected'>('valid');
  const [notes, setNotes] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { issueKyc, isIssuingKyc, issueDrawIntegrity, isIssuingDrawIntegrity } = useAdminApprovals();
  const isSubmitting = isIssuingKyc || isIssuingDrawIntegrity;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      if (activeTab === 'kyc') {
        const cleanUid = userId.trim();
        if (!cleanUid) {
          const msg = isAr ? 'يرجى إدخال معرف مستخدم صحيح (UUID أو كود المتدرب).' : 'Valid User ID or learner code required.';
          setErrorMessage(msg);
          showError(msg);
          return;
        }
        await issueKyc({
          subject_user_id: cleanUid,
          status,
          notes: notes.trim() || undefined,
        });
        setUserId('');
        setNotes('');
        const msg = isAr ? 'تم تسجيل قرار فحص الهوية (KYC) بنجاح.' : 'KYC approval issued successfully.';
        setSuccessMessage(msg);
        showSuccess(msg);
      } else {
        const cleanDid = drawId.trim();
        if (!cleanDid) {
          const msg = isAr ? 'يرجى إدخال معرف سحب صحيح.' : 'Valid Draw ID required.';
          setErrorMessage(msg);
          showError(msg);
          return;
        }
        await issueDrawIntegrity({
          draw_id: cleanDid,
          status,
          notes: notes.trim() || undefined,
        });
        setDrawId('');
        setNotes('');
        const msg = isAr ? 'تم تسجيل قرار تدقيق نزاهة السحب بنجاح.' : 'Draw integrity approval issued successfully.';
        setSuccessMessage(msg);
        showSuccess(msg);
      }
      onSuccess?.();
    } catch (err: any) {
      setErrorMessage(
        getUserErrorMessage(err, locale, 'تعذّر إصدار الموافقة حالياً. يرجى المحاولة مرة أخرى.', 'Failed to issue approval. Please try again.', 'save')
      );
      showError(err);
    }
  };

  return (
    <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-primary" />
          <span>{isAr ? 'إصدار موافقة تدقيق جديدة' : 'Issue New Verification Record'}</span>
        </h3>

        {/* Tab Switcher */}
        <div
          ref={formTabRef}
          role="tablist"
          className="relative flex items-center gap-1 bg-surface-elevated p-1 rounded-xl text-xs self-start sm:self-auto"
          data-testid="approval-form-tabs"
        >
          <AdminSlidingPill
            sliderMetrics={formTabSlider}
            variant="primary"
            roundedClassName="rounded-lg"
            data-testid="approval-form-sliding-pill"
          />
          {canKyc && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'kyc'}
              data-active-tab={activeTab === 'kyc' ? 'true' : 'false'}
              onClick={() => setActiveTab('kyc')}
              className={`relative z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-colors duration-200 cursor-pointer ${
                activeTab === 'kyc'
                  ? formTabSlider.ready
                    ? 'bg-transparent text-white'
                    : 'bg-primary text-white'
                  : 'text-content-secondary hover:text-content-primary'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{isAr ? 'هوية الفائز (KYC)' : 'Winner KYC'}</span>
            </button>
          )}
          {canDrawAudit && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'draw_integrity'}
              data-active-tab={activeTab === 'draw_integrity' ? 'true' : 'false'}
              onClick={() => setActiveTab('draw_integrity')}
              className={`relative z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-colors duration-200 cursor-pointer ${
                activeTab === 'draw_integrity'
                  ? formTabSlider.ready
                    ? 'bg-transparent text-white'
                    : 'bg-primary text-white'
                  : 'text-content-secondary hover:text-content-primary'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'نزاهة السحب' : 'Draw Integrity'}</span>
            </button>
          )}
        </div>
      </div>

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <AdminAnimatedContent
        activeKey={activeTab}
        orderedKeys={['kyc', 'draw_integrity']}
        isAr={isAr}
      >
      <form onSubmit={handleSubmit} className="space-y-4">
        {activeTab === 'kyc' ? (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-content-primary block">
              {isAr ? 'معرف المستخدم الفائز (UUID أو كود المتدرب LRN):' : 'Winner Subject User ID (UUID or Learner Code):'}
            </label>
            <input
              type="text"
              required
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="e.g. LRN-RR5DB3 or 9d3a4b..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-sm font-mono focus:border-primary focus:outline-hidden"
              data-testid="input-kyc-user-id"
            />
          </div>
        ) : (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-content-primary block">
              {isAr ? 'معرف السحب (Draw ID):' : 'Target Draw ID:'}
            </label>
            <input
              type="text"
              required
              value={drawId}
              onChange={(e) => setDrawId(e.target.value)}
              placeholder="e.g. 5 or UUID"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-sm font-mono focus:border-primary focus:outline-hidden"
              data-testid="input-draw-audit-id"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-content-primary block">
              {isAr ? 'القرار والنتيجة:' : 'Decision Status:'}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden"
            >
              <option value="valid">{isAr ? 'معتمد ومقبول (Valid / Approved)' : 'Valid / Approved'}</option>
              <option value="rejected">{isAr ? 'مرفوض (Rejected)' : 'Rejected'}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-content-secondary block">
              {isAr ? 'ملاحظات التدقيق (اختياري):' : 'Audit Notes (Optional):'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isAr ? 'تفاصيل الفحص والتوثيق...' : 'Verification details...'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-content-primary text-sm focus:border-primary focus:outline-hidden"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-xs transition-colors disabled:opacity-50"
            data-testid="submit-approval-button"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isAr ? 'تسجيل القرار رسمياً' : 'Record Official Decision'}</span>
          </button>
        </div>
      </form>
      </AdminAnimatedContent>
    </div>
  );
}
