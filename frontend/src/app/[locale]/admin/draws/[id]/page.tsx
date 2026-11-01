'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { useAdminDrawDetail } from '@/hooks/admin/useAdminDraws';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { DrawLifecyclePanel } from '@/components/admin/DrawLifecyclePanel';
import { PrizeEditor } from '@/components/admin/PrizeEditor';
import { WinnerMetadataForm } from '@/components/admin/WinnerMetadataForm';
import { DrawForm } from '@/components/admin/DrawForm';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import { getUserErrorMessage } from '@/lib/user-error';
import { Loader2, ArrowLeft, ArrowRight, Trash2 } from 'lucide-react';

export default function AdminDrawDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();
  const ArrowIcon = isAr ? ArrowRight : ArrowLeft;
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const {
    draw,
    isLoading,
    isError,
    error,
    updateDraw,
    isUpdating,
    publishDraw,
    completeDraw,
    addPrize,
    deletePrize,
    setWinner,
    deleteDraw,
    isDeleting,
  } = useAdminDrawDetail(id);

  if (isLoading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-xs text-content-secondary">{isAr ? 'جارِ تحميل السحب...' : 'Loading draw details...'}</p>
      </div>
    );
  }

  if (isError || !draw) {
    return (
      <div className="p-6 rounded-2xl bg-surface border border-border-subtle text-content-primary text-sm">
        {getUserErrorMessage(error, locale, 'تعذّر العثور على بيانات السحب المطلوب.', 'Draw not found or unavailable.', 'load')}
      </div>
    );
  }

  const isLocked = draw.status === 'locked' || draw.status === 'completed';

  const handleConfirmDeleteDraw = async () => {
    try {
      await deleteDraw();
      setIsDeleteModalOpen(false);
      showSuccess(isAr ? 'تم حذف السحب بنجاح.' : 'Draw deleted successfully.');
      router.push(`/${locale}/admin/draws`);
    } catch (err) {
      showError(err);
    }
  };

  return (
    <AdminGuard requiredCapability="manage_platform_settings">
      <div className="space-y-8 max-w-5xl" data-testid="admin-draw-detail-page">
        {/* Navigation Breadcrumb & Delete Draw Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href={`/${locale}/admin/draws`}
              className="p-2 rounded-xl border border-border-subtle text-content-secondary hover:text-content-primary hover:bg-surface-elevated transition-colors"
            >
              <ArrowIcon className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-primary capitalize">
                  {draw.tier} • {draw.execution_type}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-content-primary">
                {isAr ? draw.title_ar : draw.title_en}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDeleteModalOpen(true)}
            disabled={isDeleting}
            data-testid="delete-draw-detail-btn"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 w-fit"
          >
            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            <span>{isAr ? 'حذف السحب نهائياً' : 'Delete Draw'}</span>
          </button>
        </div>

        {/* Lifecycle & Status Panel */}
        <DrawLifecyclePanel
          draw={draw}
          onPublish={publishDraw}
          onComplete={completeDraw}
        />

        {/* Prize Inventory Management */}
        <PrizeEditor
          prizes={draw.prizes || []}
          isLocked={isLocked}
          onAddPrize={addPrize}
          onDeletePrize={deletePrize}
        />

        {/* Winner Recording */}
        <WinnerMetadataForm
          winner={draw.winner}
          isCompleted={draw.status === 'completed'}
          onSetWinner={setWinner}
        />

        {/* Edit Draw Form */}
        {!isLocked && (
          <DrawForm
            initialDraw={draw}
            onSubmit={async (payload) => {
              try {
                await updateDraw(payload);
                showSuccess(isAr ? 'تم حفظ التعديلات بنجاح.' : 'Changes saved successfully.');
              } catch (err) {
                showError(err);
              }
            }}
            isLoading={isUpdating}
          />
        )}

        <ConfirmDialog
          isOpen={isDeleteModalOpen}
          title={isAr ? 'تأكيد حذف السحب' : 'Confirm Draw Deletion'}
          description={
            isAr
              ? `هل أنت متأكد من حذف السحب "${draw.title_ar}" نهائياً مع الجوائز المرتبطة به؟ لا يمكن التراجع عن هذا الإجراء.`
              : `Are you sure you want to permanently delete "${draw.title_en}" and its associated prizes? This action cannot be undone.`
          }
          confirmText={isAr ? 'نعم، احذف السحب' : 'Yes, Delete Draw'}
          cancelText={isAr ? 'إلغاء' : 'Cancel'}
          isDestructive
          isLoading={isDeleting}
          onConfirm={handleConfirmDeleteDraw}
          onClose={() => setIsDeleteModalOpen(false)}
        />
      </div>
    </AdminGuard>
  );
}
