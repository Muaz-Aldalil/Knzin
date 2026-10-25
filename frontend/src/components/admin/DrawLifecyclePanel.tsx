'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { DrawRecord } from '@/types/admin';
import { StatusBadge } from './StatusBadge';
import { ConfirmDialog } from './ConfirmDialog';
import { useAdminFeedback } from './AdminFeedbackContext';
import { ShieldCheck, Eye, Sparkles } from 'lucide-react';

interface DrawLifecyclePanelProps {
  draw: DrawRecord;
  onPublish: () => Promise<any>;
  onComplete: () => Promise<any>;
}

export function DrawLifecyclePanel({ draw, onPublish, onComplete }: DrawLifecyclePanelProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();

  const [isPublishOpen, setIsPublishOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handlePublishConfirm = async () => {
    try {
      setIsLoading(true);
      await onPublish();
      setIsPublishOpen(false);
      showSuccess(isAr ? 'تم نشر السحب للجمهور بنجاح.' : 'Draw published successfully.');
    } catch (err: any) {
      showError(err?.message || (isAr ? 'فشل نشر السحب.' : 'Failed to publish draw.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteConfirm = async () => {
    try {
      setIsLoading(true);
      await onComplete();
      setIsCompleteOpen(false);
      showSuccess(isAr ? 'تم إتمام واختتام السحب بنجاح.' : 'Draw completed successfully.');
    } catch (err: any) {
      showError(err?.message || (isAr ? 'فشل إتمام السحب.' : 'Failed to complete draw.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <span>{isAr ? 'حالة السحب والنشر للجمهور' : 'Draw Status & Publication'}</span>
          </h3>
          <div className="flex items-center gap-2 mt-2">
            <StatusBadge status={draw.status} />
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                draw.is_published
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-amber-500/10 text-amber-500'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
              {draw.is_published
                ? isAr
                  ? 'نشط ومنشور للجمهور'
                  : 'Active & Published'
                : isAr
                  ? 'مسودة (غير مرئي للجمهور)'
                  : 'Draft (Hidden)'}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {!draw.is_published && (
            <button
              onClick={() => setIsPublishOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white font-bold text-xs shadow-xs hover:bg-primary-hover transition-colors cursor-pointer"
              data-testid="publish-draw-button"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{isAr ? 'تفعيل ونشر السحب للجمهور' : 'Activate & Publish Draw'}</span>
            </button>
          )}

          {draw.is_published && draw.status !== 'completed' && draw.winner && (
            <button
              onClick={() => setIsCompleteOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              data-testid="complete-draw-button"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'إتمام السحب واعتماد الفائز' : 'Complete Draw & Finalize Winner'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        isOpen={isPublishOpen}
        title={isAr ? 'نشر السحب للجمهور' : 'Publish Draw to Public'}
        description={
          isAr
            ? 'سيؤدي هذا الإجراء إلى تفعيل السحب وإظهاره على المنصة العامة للمستخدمين.'
            : 'This will activate the draw and make it visible to users on the public platform.'
        }
        isLoading={isLoading}
        onConfirm={handlePublishConfirm}
        onClose={() => setIsPublishOpen(false)}
      />

      <ConfirmDialog
        isOpen={isCompleteOpen}
        title={isAr ? 'إتمام السحب واعتماد الفائز' : 'Complete Draw & Finalize Winner'}
        description={
          isAr
            ? `سيتم وسم السحب كمكتمل واعتماد التذكرة الفائزة ${draw.winner?.winning_ticket_serial}.`
            : `Mark draw completed and finalize winning ticket ${draw.winner?.winning_ticket_serial}.`
        }
        isLoading={isLoading}
        onConfirm={handleCompleteConfirm}
        onClose={() => setIsCompleteOpen(false)}
      />
    </div>
  );
}
