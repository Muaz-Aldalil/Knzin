'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { useAdminAffiliates, useAdminAffiliateLedger, AdminAffiliateItem } from '@/hooks/admin/useAdminAffiliates';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { DataTable, Column } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { MoneyText } from '@/components/admin/MoneyText';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import { formatDate } from '@/lib/admin/format';
import { Users, Search, BookOpen, X, CheckCircle2, Loader2 } from 'lucide-react';

export default function AdminAffiliatesPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const { showSuccess, showError } = useAdminFeedback();

  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<AdminAffiliateItem | null>(null);
  const [zeroingUser, setZeroingUser] = useState<AdminAffiliateItem | null>(null);
  const [zeroNotes, setZeroNotes] = useState('');

  const {
    affiliates,
    meta,
    isLoading,
    zeroBalance,
    isZeroingBalance,
  } = useAdminAffiliates(page, activeSearch);
  const { ledgerItems, isLoading: isLedgerLoading } = useAdminAffiliateLedger(selectedUser?.user_id ?? null);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setActiveSearch(searchTerm);
  };

  const handleConfirmZeroBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zeroingUser) return;
    try {
      await zeroBalance({
        userId: zeroingUser.user_id,
        notes: zeroNotes.trim() || undefined,
      });
      showSuccess(
        isAr
          ? `تم تصفير رصيد المسوق (${zeroingUser.email}) وتسجيل التحويل اليدوي بنجاح.`
          : `Zeroed balance for ${zeroingUser.email} and recorded manual settlement.`
      );
      if (selectedUser && selectedUser.user_id === zeroingUser.user_id) {
        setSelectedUser({
          ...selectedUser,
          available_cents: 0,
          pending_cents: 0,
          pending_payout_count: 0,
        });
      }
      setZeroingUser(null);
      setZeroNotes('');
    } catch (err: any) {
      showError(err, undefined, isAr ? 'تعذر تصفير الرصيد.' : 'Failed to zero balance.');
    }
  };

  const columns: Column<AdminAffiliateItem>[] = [
    {
      key: 'user_id',
      header: isAr ? 'المعرف' : 'User ID',
      render: (item) => <span className="font-mono text-xs text-content-secondary">#{item.user_id}</span>,
    },
    {
      key: 'email',
      header: isAr ? 'البريد الإلكتروني / الحساب' : 'Affiliate Account',
      render: (item) => (
        <div>
          <span className="font-bold text-content-primary block">{item.email}</span>
          <span className="text-xs font-mono text-primary">{item.learner_code}</span>
        </div>
      ),
    },
    {
      key: 'available_cents',
      header: isAr ? 'الرصيد المتاح' : 'Available',
      render: (item) => <MoneyText cents={item.available_cents} />,
    },
    {
      key: 'pending_cents',
      header: isAr ? 'قيد الاستحقاق' : 'Pending',
      render: (item) => (
        <span className="font-mono text-xs text-amber-400">
          <MoneyText cents={item.pending_cents} />
        </span>
      ),
    },
    {
      key: 'lifetime_earned_cents',
      header: isAr ? 'إجمالي الأرباح' : 'Lifetime Earned',
      render: (item) => <MoneyText cents={item.lifetime_earned_cents} />,
    },
    {
      key: 'accounts_created_count',
      header: isAr ? 'حسابات مسجلة' : 'Accounts Created',
      render: (item) => (
        <span className="font-mono text-xs font-bold text-content-primary tabular-nums">
          {item.accounts_created_count ?? 0}
        </span>
      ),
    },
    {
      key: 'referred_buyers_count',
      header: isAr ? 'مشترون للدورات' : 'Course Buyers',
      render: (item) => (
        <span className="font-mono text-xs font-bold text-emerald-500 tabular-nums">
          {item.referred_buyers_count ?? 0}
        </span>
      ),
    },
    {
      key: 'pending_payout_count',
      header: isAr ? 'طلبات سحب معلقة' : 'Pending Payouts',
      render: (item) =>
        item.pending_payout_count > 0 ? (
          <span className="text-xs font-bold text-amber-500">
            {item.pending_payout_count}
          </span>
        ) : (
          <span className="text-xs text-content-muted">0</span>
        ),
    },
    {
      key: 'actions',
      header: isAr ? 'الإجراءات' : 'Actions',
      render: (item) => {
        const hasBalanceToZero = (item.available_cents ?? 0) > 0 || (item.pending_cents ?? 0) > 0;
        return (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSelectedUser(item)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-semibold text-content-primary transition-colors cursor-pointer"
              data-testid={`inspect-ledger-${item.user_id}`}
            >
              <BookOpen className="w-3.5 h-3.5 text-primary" />
              <span>{isAr ? 'عرض السجل' : 'View Ledger'}</span>
            </button>
            {hasBalanceToZero && (
              <button
                type="button"
                onClick={() => {
                  setZeroNotes('');
                  setZeroingUser(item);
                }}
                data-testid={`zero-balance-btn-${item.user_id}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'تصفير الرصيد (تحويل يدوي)' : 'Zero Balance'}</span>
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const renderAffiliateMobileCard = (item: AdminAffiliateItem) => {
    const hasBalanceToZero = (item.available_cents ?? 0) > 0 || (item.pending_cents ?? 0) > 0;
    return (
      <div className="space-y-3" data-testid={`affiliate-card-${item.user_id}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="font-bold text-content-primary text-sm block truncate">
              {item.email}
            </span>
            <span className="font-mono text-xs text-primary inline-block mt-0.5">
              {item.referral_code}
            </span>
          </div>
          {item.pending_payout_count > 0 && (
            <span className="text-[11px] font-bold text-amber-500 shrink-0">
              {item.pending_payout_count} {isAr ? 'طلبات معلقة' : 'Pending'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-surface-elevated/60 border border-border-subtle text-xs">
          <div>
            <span className="text-[10px] text-content-muted block">{isAr ? 'المتاح' : 'Available'}</span>
            <span className="font-bold text-content-primary text-xs block mt-0.5">
              <MoneyText cents={item.available_cents} />
            </span>
          </div>
          <div>
            <span className="text-[10px] text-content-muted block">{isAr ? 'قيد الاستحقاق' : 'Pending'}</span>
            <span className="font-bold text-amber-400 text-xs block mt-0.5">
              <MoneyText cents={item.pending_cents} />
            </span>
          </div>
          <div>
            <span className="text-[10px] text-content-muted block">{isAr ? 'إجمالي الأرباح' : 'Lifetime'}</span>
            <span className="font-bold text-emerald-400 text-xs block mt-0.5">
              <MoneyText cents={item.lifetime_earned_cents} />
            </span>
          </div>
          <div>
            <span className="text-[10px] text-content-muted block">{isAr ? 'حسابات مسجلة' : 'Accounts Created'}</span>
            <span className="font-mono font-bold text-content-primary text-xs block mt-0.5 tabular-nums">
              {item.accounts_created_count ?? 0}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-content-muted block">{isAr ? 'مشترون للدورات' : 'Course Buyers'}</span>
            <span className="font-mono font-bold text-emerald-500 text-xs block mt-0.5 tabular-nums">
              {item.referred_buyers_count ?? 0}
            </span>
          </div>
        </div>

        <div className="pt-1 flex flex-col sm:flex-row gap-2">
          <button
            onClick={() => setSelectedUser(item)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-semibold text-content-primary transition-colors cursor-pointer"
            data-testid={`inspect-ledger-${item.user_id}`}
          >
            <BookOpen className="w-3.5 h-3.5 text-primary" />
            <span>{isAr ? 'عرض السجل المالي' : 'View Financial Ledger'}</span>
          </button>
          {hasBalanceToZero && (
            <button
              type="button"
              onClick={() => {
                setZeroNotes('');
                setZeroingUser(item);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'تصفير الرصيد (تم الدفع)' : 'Zero Balance (Paid)'}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <AdminGuard requiredCapability={['manage_platform_settings', 'settle_affiliate_payout']}>
      <div className="space-y-6" data-testid="admin-affiliates-page">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-content-primary flex items-center gap-3">
              <Users className="w-7 h-7 text-primary" />
              <span>{isAr ? 'دليل المسوقين وأرصدة شركاء الـ 40%' : '40% Partners Oversight & Balances'}</span>
            </h1>
            <p className="text-sm text-content-secondary mt-1">
              {isAr
                ? 'استعراض الأرصدة التراكمية وسجلات المعاملات المالية مع إمكانية تصفير الرصيد بضغطة واحدة بعد التحويل اليدوي أو عبر ويسترن يونيون.'
                : 'Inspect partner balances and ledger histories, or zero out balances in 1 click after manual or Western Union settlement.'}
            </p>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث بالبريد أو كود الإحالة...' : 'Search by email or code...'}
                className="w-64 ps-10 pe-4 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary focus:outline-hidden transition-colors"
              />
              <Search className="w-4 h-4 text-content-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary text-slate-950 font-bold text-xs hover:bg-primary-hover transition-colors cursor-pointer"
            >
              {isAr ? 'بحث' : 'Search'}
            </button>
            {activeSearch && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setActiveSearch('');
                }}
                className="p-2 rounded-xl border border-border-subtle text-content-muted hover:text-content-primary"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>

        {/* Affiliates Table */}
        <DataTable
          columns={columns}
          data={affiliates}
          keyExtractor={(item) => item.user_id}
          isLoading={isLoading}
          currentPage={meta?.current_page}
          lastPage={meta?.last_page}
          onPageChange={(p) => setPage(p)}
          emptyMessage={isAr ? 'لم يتم العثور على مسوقين مطابقين للبحث.' : 'No affiliates found.'}
          mobileRenderer={renderAffiliateMobileCard}
        />

        {/* 1-Click Balance Zeroing Confirmation Modal */}
        {zeroingUser && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleConfirmZeroBalance}
              className="bg-surface-card border border-border-subtle rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
              data-testid="zero-balance-dialog"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-surface-elevated text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-content-primary">
                    {isAr ? 'تصفير رصيد المسوق بعد التحويل اليدوي' : 'Zero Affiliate Balance (Manual Payout)'}
                  </h3>
                  <p className="text-xs text-content-secondary mt-0.5">{zeroingUser.email}</p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-elevated/60 border border-border-subtle text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-content-secondary">{isAr ? 'الرصيد المتاح حالياً:' : 'Available Balance:'}</span>
                  <MoneyText cents={zeroingUser.available_cents} className="font-bold text-content-primary" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-content-secondary">{isAr ? 'رصيد قيد الاستحقاق:' : 'Pending Balance:'}</span>
                  <MoneyText cents={zeroingUser.pending_cents} className="font-bold text-amber-400" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-content-secondary block">
                  {isAr ? 'ملاحظات التحويل اليدوي (اختياري):' : 'Manual Payout Note (Optional):'}
                </label>
                <input
                  type="text"
                  value={zeroNotes}
                  onChange={(e) => setZeroNotes(e.target.value)}
                  placeholder={isAr ? 'مثال: تم التسليم عبر ويسترن يونيون / تواصل مباشر...' : 'e.g. Paid via Western Union / WhatsApp...'}
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-xs text-content-primary focus:border-primary focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setZeroingUser(null)}
                  disabled={isZeroingBalance}
                  className="px-4 py-2 rounded-xl border border-border-subtle text-xs font-semibold text-content-secondary hover:text-content-primary"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isZeroingBalance}
                  data-testid="confirm-zero-balance-btn"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isZeroingBalance && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isAr ? 'تأكيد تصفير الرصيد ($0.00)' : 'Confirm Zero Balance ($0.00)'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Immutable Ledger Drawer / Modal */}
        {selectedUser && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-end p-0">
            <div className="w-full max-w-2xl bg-surface-card h-full border-s border-border-subtle shadow-2xl flex flex-col">
              {/* Drawer Header */}
              <div className="p-6 border-b border-border-subtle flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-lg text-content-primary">
                      {isAr ? 'سجل المعاملات الموثق' : 'Immutable Transaction Ledger'}
                    </span>
                    <span className="text-primary text-xs font-mono font-bold">
                      #{selectedUser.user_id}
                    </span>
                  </div>
                  <p className="text-xs text-content-secondary mt-1">{selectedUser.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {((selectedUser.available_cents ?? 0) > 0 || (selectedUser.pending_cents ?? 0) > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setZeroNotes('');
                        setZeroingUser(selectedUser);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تصفير الرصيد' : 'Zero Balance'}</span>
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedUser(null)}
                    className="p-2 rounded-xl border border-border-subtle hover:bg-surface-elevated text-content-secondary"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Ledger Summary Stats */}
              <div className="p-4 bg-surface-elevated/40 border-b border-border-subtle grid grid-cols-3 gap-2 text-center">
                <div>
                  <span className="text-[11px] text-content-secondary block">
                    {isAr ? 'المتاح' : 'Available'}
                  </span>
                  <MoneyText cents={selectedUser.available_cents} className="text-sm" />
                </div>
                <div>
                  <span className="text-[11px] text-content-secondary block">
                    {isAr ? 'قيد الاستحقاق' : 'Pending'}
                  </span>
                  <MoneyText cents={selectedUser.pending_cents} className="text-sm text-amber-400" />
                </div>
                <div>
                  <span className="text-[11px] text-content-secondary block">
                    {isAr ? 'إجمالي الأرباح' : 'Lifetime'}
                  </span>
                  <MoneyText cents={selectedUser.lifetime_earned_cents} className="text-sm" />
                </div>
              </div>

              {/* Ledger Entries List */}
              <div className="flex-1 overflow-y-auto p-6 space-y-3">
                {isLedgerLoading ? (
                  <p className="text-center py-12 text-sm text-content-muted">
                    {isAr ? 'جارِ تحميل السجل...' : 'Loading ledger entries...'}
                  </p>
                ) : ledgerItems.length === 0 ? (
                  <p className="text-center py-12 text-sm text-content-muted">
                    {isAr ? 'لا توجد حركات مسجلة لهذا الحساب.' : 'No ledger entries for this account.'}
                  </p>
                ) : (
                  ledgerItems.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-4 rounded-xl bg-surface-elevated border border-border-subtle flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-content-primary">
                            {entry.entry_type}
                          </span>
                          <StatusBadge status={entry.status} />
                        </div>
                        <div className="text-xs text-content-secondary">
                          {entry.order_number && (
                            <span>{isAr ? `طلب: ${entry.order_number}` : `Order: ${entry.order_number}`} • </span>
                          )}
                          {entry.payout_number && (
                            <span>{isAr ? `سحب: ${entry.payout_number}` : `Payout: ${entry.payout_number}`} • </span>
                          )}
                          <span>{formatDate(entry.created_at, locale)}</span>
                        </div>
                      </div>

                      <div className="text-end">
                        <MoneyText cents={entry.amount_cents} showSign className="text-base" />
                        {entry.matures_at && (
                          <span className="text-[10px] text-content-muted block mt-0.5">
                            {isAr ? 'استحقاق: ' : 'Matures: '}
                            {formatDate(entry.matures_at, locale)}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminGuard>
  );
}

