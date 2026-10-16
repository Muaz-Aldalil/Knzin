'use client';

import React from 'react';
import { useLocale } from 'next-intl';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const normalized = status.toLowerCase();

  let styles = 'bg-surface-secondary text-content-secondary';
  let label = status;

  switch (normalized) {
    case 'upcoming':
      styles = 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
      label = isAr ? 'قادم' : 'Upcoming';
      break;
    case 'locked':
      styles = 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400';
      label = isAr ? 'مغلق للسحب' : 'Locked';
      break;
    case 'completed':
    case 'cleared':
    case 'valid':
    case 'active':
      styles = 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
      label =
        normalized === 'completed'
          ? isAr
            ? 'مكتمل'
            : 'Completed'
          : normalized === 'cleared'
          ? isAr
            ? 'تم التحويل'
            : 'Cleared'
          : normalized === 'valid'
          ? isAr
            ? 'سارٍ'
            : 'Valid'
          : isAr
          ? 'نشط'
          : 'Active';
      break;
    case 'available':
      styles = 'bg-blue-500/10 text-blue-600 dark:text-blue-400';
      label = isAr ? 'متاح للسحب' : 'Available';
      break;
    case 'pending':
    case 'requested':
    case 'processing':
      styles = 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
      label =
        normalized === 'requested'
          ? isAr
            ? 'مطلوب'
            : 'Requested'
          : normalized === 'processing'
          ? isAr
            ? 'قيد المعالجة'
            : 'Processing'
          : isAr
          ? 'قيد الانتظار'
          : 'Pending';
      break;
    case 'rejected':
    case 'cancelled':
    case 'revoked':
    case 'suspended':
      styles = 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
      label =
        normalized === 'rejected'
          ? isAr
            ? 'مرفوض'
            : 'Rejected'
          : normalized === 'cancelled'
          ? isAr
            ? 'ملغى'
            : 'Cancelled'
          : normalized === 'revoked'
          ? isAr
            ? 'مسحوب / ملغى'
            : 'Revoked'
          : isAr
          ? 'معطل'
          : 'Suspended';
      break;
    case 'superseded':
      styles = 'bg-surface-secondary text-content-muted';
      label = isAr ? 'مستبدل' : 'Superseded';
      break;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${styles} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
      <span>{label}</span>
    </span>
  );
}
