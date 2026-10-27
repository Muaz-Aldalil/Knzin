'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { useAdminUsers, UserItem, isProtectedOwnerUser } from '@/hooks/admin/useAdminUsers';
import { useAdminSession } from '@/hooks/admin/useAdminSession';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { DataTable, Column } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { CapabilityManager } from '@/components/admin/CapabilityManager';
import { formatDate } from '@/lib/admin/format';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackContext';
import { UserCheck, Search, Shield, ShieldCheck, X, Copy, Check, Lock, Sparkles } from 'lucide-react';

const CAPABILITY_LABELS: Record<string, { ar: string; en: string }> = {
  manage_admin_capabilities: { ar: 'إدارة المشرفين', en: 'Manage Admins' },
  manage_platform_settings: { ar: 'إعدادات المنصة', en: 'Platform Settings' },
  adjudicate_affiliate_coprize: { ar: 'جوائز الشركاء', en: 'Partner Co-Prizes' },
  settle_affiliate_payout: { ar: 'تسوية الأرباح', en: 'Affiliate Payouts' },
  issue_kyc_approval: { ar: 'توثيق الهوية KYC', en: 'KYC Approval' },
  issue_draw_audit_approval: { ar: 'نزاهة السحب', en: 'Draw Audit' },
};

export default function AdminUsersPage() {
  const locale = useLocale();
  const isAr = locale === 'ar';

  const { user: currentAdmin } = useAdminSession();
  const { showSuccess, showError } = useAdminFeedback();
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const {
    users,
    meta,
    isLoading,
    grantCapability,
    revokeCapability,
    toggleInfluencer,
    isTogglingInfluencer,
  } = useAdminUsers(page, activeSearch);

  const handleToggleInfluencer = async (item: UserItem) => {
    const nextValue = !item.is_influencer;
    try {
      await toggleInfluencer({ userId: item.id, is_influencer: nextValue });
      showSuccess(
        nextValue
          ? isAr
            ? 'تم منح المستخدم صلاحية مؤثر (استكشاف جميع الدورات والمحتوى).'
            : 'Influencer permission granted (full course exploration unlocked).'
          : isAr
            ? 'تم إلغاء صلاحية المؤثر من المستخدم.'
            : 'Influencer permission revoked.'
      );
      if (selectedUser && String(selectedUser.id) === String(item.id)) {
        setSelectedUser((prev) => (prev ? { ...prev, is_influencer: nextValue } : null));
      }
    } catch (err: any) {
      showError(err?.message || (isAr ? 'فشل تحديث صلاحية المؤثر.' : 'Failed to update Influencer permission.'));
    }
  };

  const handleCopyId = (id: string | number) => {
    const strId = String(id);
    navigator.clipboard?.writeText(strId);
    setCopiedId(strId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setActiveSearch(searchTerm);
  };

  const handleSelectUserForAccess = (item: UserItem) => {
    if (isProtectedOwnerUser(item)) {
      return;
    }
    setSelectedUser(item);
  };

  const columns: Column<UserItem>[] = [
    {
      key: 'id',
      header: isAr ? 'المعرف' : 'ID',
      className: 'min-w-[125px] whitespace-nowrap',
      render: (item) => {
        const idStr = String(item.id);
        const isCopied = copiedId === idStr;
        return (
          <div className="flex items-center gap-1.5 whitespace-nowrap group">
            <span
              className="font-mono text-xs font-bold text-content-primary bg-surface-elevated px-2 py-0.5 rounded-md inline-block select-all"
              title={idStr}
            >
              <bdi dir="ltr">#{idStr.slice(0, 8)}</bdi>
            </span>
            <button
              type="button"
              onClick={() => handleCopyId(item.id)}
              className="p-1 min-w-6 min-h-6 inline-flex items-center justify-center rounded hover:bg-surface-elevated text-content-muted hover:text-content-primary transition-colors cursor-pointer"
              title={isAr ? 'نسخ المعرف الكامل' : 'Copy Full UUID'}
              aria-label={isAr ? 'نسخ المعرف الكامل' : 'Copy Full UUID'}
            >
              {isCopied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity" />}
            </button>
          </div>
        );
      },
    },
    {
      key: 'email',
      header: isAr ? 'المستخدم والبريد' : 'User & Email',
      className: 'min-w-[200px] max-w-[280px]',
      render: (item) => (
        <div className="space-y-0.5 py-0.5 min-w-0">
          {item.display_name && (
            <span className="font-extrabold text-content-primary text-xs block truncate">
              {item.display_name}
            </span>
          )}
          <span
            className="font-bold text-content-primary text-sm block truncate"
            title={item.email}
          >
            {item.email}
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {item.learner_code && (
              <span className="font-mono text-xs text-primary block truncate font-medium">
                <bdi dir="ltr">{item.learner_code}</bdi>
              </span>
            )}
            {item.is_influencer && (
              <span
                data-testid={`user-influencer-badge-${item.id}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-gold/15 text-brand-gold text-[10px] font-extrabold border border-brand-gold/30"
              >
                <Sparkles className="w-3 h-3" />
                <span>{isAr ? 'مؤثر معتمد' : 'Influencer'}</span>
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: isAr ? 'الحالة' : 'Status',
      className: 'min-w-[100px] whitespace-nowrap text-center',
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: 'capabilities',
      header: isAr ? 'الصلاحيات الإدارية' : 'Admin Capabilities',
      className: 'min-w-[240px]',
      render: (item) => {
        const caps = item.capabilities || item.active_capabilities || [];
        if (caps.length === 0 && !isProtectedOwnerUser(item)) {
          return <span className="text-xs text-content-muted whitespace-nowrap">{isAr ? 'مستخدم عادي (لا توجد)' : 'None (Regular User)'}</span>;
        }

        // If user has all 6 capabilities or is the protected owner -> display Super Admin badge
        if (caps.length >= 6 || isProtectedOwnerUser(item)) {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{isAr ? 'مشرف عام (كامل الصلاحيات)' : 'Super Admin (All 6)'}</span>
            </span>
          );
        }

        return (
          <div className="flex flex-wrap gap-1 max-w-[320px]">
            {caps.slice(0, 3).map((c) => {
              const label = CAPABILITY_LABELS[c] ? (isAr ? CAPABILITY_LABELS[c].ar : CAPABILITY_LABELS[c].en) : c;
              return (
                <span
                  key={c}
                  title={c}
                  className="px-2 py-0.5 rounded-md bg-surface-elevated text-content-secondary text-[11px] font-medium whitespace-nowrap"
                >
                  {label}
                </span>
              );
            })}
            {caps.length > 3 && (
              <span
                className="px-1.5 py-0.5 rounded-md bg-surface-elevated text-content-muted text-[11px] font-medium whitespace-nowrap"
                title={caps.slice(3).map(c => CAPABILITY_LABELS[c] ? (isAr ? CAPABILITY_LABELS[c].ar : CAPABILITY_LABELS[c].en) : c).join(', ')}
              >
                +{caps.length - 3} {isAr ? 'أخرى' : 'more'}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'created_at',
      header: isAr ? 'تاريخ التسجيل' : 'Registered At',
      className: 'min-w-[160px] whitespace-nowrap',
      render: (item) => (
        <span className="text-xs text-content-secondary font-medium whitespace-nowrap">
          {formatDate(item.created_at, locale)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: isAr ? 'الإجراءات' : 'Actions',
      className: 'min-w-[150px] whitespace-nowrap text-end',
      render: (item) => {
        if (isProtectedOwnerUser(item)) {
          return (
            <div className="flex items-center justify-end whitespace-nowrap">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated/60 text-xs font-bold text-content-muted whitespace-nowrap shrink-0 select-none"
                data-testid={`protected-owner-lock-${item.id}`}
                title={
                  isAr
                    ? 'حساب المالك الأساسي محمي دائماً ولا يمكن تعديل أو سحب صلاحياته'
                    : 'Protected System Owner account cannot have its access modified or revoked'
                }
              >
                <Lock className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>{isAr ? 'حساب المالك محمي' : 'Protected Owner'}</span>
              </span>
            </div>
          );
        }

        return (
          <div className="flex items-center justify-end gap-2 whitespace-nowrap">
            <button
              type="button"
              disabled={isTogglingInfluencer}
              onClick={() => void handleToggleInfluencer(item)}
              data-testid={`toggle-influencer-btn-${item.id}`}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                item.is_influencer
                  ? 'bg-brand-gold/15 border-brand-gold/40 text-brand-gold hover:bg-brand-gold/25'
                  : 'bg-surface-elevated border-border-subtle text-content-secondary hover:text-brand-gold'
              }`}
              title={
                isAr
                  ? 'منح أو سحب صلاحية مؤثر (استكشاف جميع الدورات مجاناً)'
                  : 'Grant or revoke Influencer course exploration permission'
              }
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{item.is_influencer ? (isAr ? 'مؤثر ✓' : 'Influencer ✓') : (isAr ? 'منح مؤثر' : 'Make Influencer')}</span>
            </button>
            <button
              onClick={() => handleSelectUserForAccess(item)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-content-primary hover:text-primary transition-colors whitespace-nowrap shrink-0 shadow-2xs cursor-pointer active:scale-95"
              data-testid={`manage-user-caps-${item.id}`}
            >
              <Shield className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{isAr ? 'إدارة الصلاحيات' : 'Manage Access'}</span>
            </button>
          </div>
        );
      },
    },
  ];

  const renderUserMobileCard = (item: UserItem) => {
    const caps = item.capabilities || item.active_capabilities || [];
    const isProtectedOwner = isProtectedOwnerUser(item);
    const isSuperAdmin = caps.length >= 6 || isProtectedOwner;
    const idStr = String(item.id);
    const isCopied = copiedId === idStr;

    return (
      <div className="space-y-3.5 p-1" data-testid={`user-card-${item.id}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <span
                className="font-mono text-[11px] font-bold text-content-primary bg-surface-elevated px-2 py-0.5 rounded inline-block select-all shrink-0"
                title={idStr}
              >
                <bdi dir="ltr">#{idStr.slice(0, 8)}</bdi>
              </span>
              <button
                type="button"
                onClick={() => handleCopyId(item.id)}
                className="p-1 rounded hover:bg-surface-elevated text-content-muted hover:text-content-primary transition-colors cursor-pointer"
                title={isAr ? 'نسخ المعرف' : 'Copy ID'}
              >
                {isCopied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              </button>
              <StatusBadge status={item.status} />
            </div>
            <span className="font-bold text-content-primary text-sm block truncate" title={item.email}>
              {item.email}
            </span>
            {item.learner_code && (
              <span className="font-mono text-xs text-primary block truncate font-medium">
                <bdi dir="ltr">{item.learner_code}</bdi>
              </span>
            )}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-surface-elevated/60 text-xs space-y-2">
          <div className="flex items-center justify-between text-[11px] text-content-muted">
            <span>{isAr ? 'الصلاحيات الإدارية:' : 'Capabilities:'}</span>
            <span>{isProtectedOwner ? 6 : caps.length} {isAr ? 'صلاحيات' : 'caps'}</span>
          </div>

          {caps.length === 0 && !isProtectedOwner ? (
            <span className="text-xs text-content-muted block">{isAr ? 'مستخدم عادي (لا توجد)' : 'None (Regular User)'}</span>
          ) : isSuperAdmin ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{isAr ? 'مشرف عام (كامل الصلاحيات)' : 'Super Admin (All 6)'}</span>
            </div>
          ) : (
            <div className="flex flex-wrap gap-1">
              {caps.map((c: string) => {
                const label = CAPABILITY_LABELS[c] ? (isAr ? CAPABILITY_LABELS[c].ar : CAPABILITY_LABELS[c].en) : c;
                return (
                  <span
                    key={c}
                    className="px-2 py-0.5 rounded-md bg-surface-card text-content-secondary text-[10px] font-medium whitespace-nowrap"
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          )}

          <div className="text-[10px] text-content-muted pt-1.5 border-t border-border-subtle flex items-center justify-between">
            <span>{isAr ? 'تاريخ التسجيل:' : 'Registered:'}</span>
            <span className="font-medium text-content-secondary">{formatDate(item.created_at, locale)}</span>
          </div>
        </div>

        <div className="pt-0.5">
          {isProtectedOwner ? (
            <div
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-surface-elevated/60 text-xs font-bold text-content-muted select-none"
              data-testid={`protected-owner-lock-${item.id}`}
            >
              <Lock className="w-4 h-4 text-primary shrink-0" />
              <span>{isAr ? 'حساب المالك محمي' : 'Protected Owner'}</span>
            </div>
          ) : (
            <button
              onClick={() => handleSelectUserForAccess(item)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-bold text-content-primary hover:text-primary transition-colors cursor-pointer active:scale-98 shadow-2xs"
              data-testid={`manage-user-caps-${item.id}`}
            >
              <Shield className="w-4 h-4 text-primary shrink-0" />
              <span>{isAr ? 'إدارة الصلاحيات' : 'Manage Access'}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <AdminGuard requiredCapability="manage_admin_capabilities">
      <div className="space-y-6" data-testid="admin-users-page">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-content-primary flex items-center gap-3">
              <UserCheck className="w-7 h-7 text-primary shrink-0" />
              <span>{isAr ? 'المستخدمون والصلاحيات الإدارية' : 'Users & Access Control'}</span>
            </h1>
            <p className="text-sm text-content-secondary mt-1">
              {isAr
                ? 'منح وسحب الصلاحيات الإدارية الست للمشرفين بصورة محكمة ومراقبة أمنياً.'
                : 'Grant and revoke specific administrative capabilities with strict anti-self-elevation invariants.'}
            </p>
          </div>

          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isAr ? 'بحث بالاسم، البريد، المعرف أو الكود...' : 'Search username, email, ID or code...'}
                className="w-full sm:w-72 ps-10 pe-4 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-sm text-content-primary focus:border-primary focus:outline-hidden transition-colors"
              />
              <Search className="w-4 h-4 text-content-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover transition-colors shrink-0 cursor-pointer"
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
                className="p-2 rounded-xl border border-border-subtle text-content-muted hover:text-content-primary shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>

        {/* Users Table */}
        <DataTable
          columns={columns}
          data={users}
          keyExtractor={(item) => item.id}
          isLoading={isLoading}
          currentPage={meta?.current_page}
          lastPage={meta?.last_page}
          onPageChange={(p) => setPage(p)}
          emptyMessage={isAr ? 'لم يتم العثور على مستخدمين.' : 'No users found.'}
          mobileRenderer={renderUserMobileCard}
          breakpoint="lg"
          minWidth="min-w-[960px]"
          transitionKey={`${activeSearch}::${page}`}
        />

        {/* Capability Manager Dialog */}
        {selectedUser && !isProtectedOwnerUser(selectedUser) && (
          <CapabilityManager
            user={selectedUser}
            currentUserId={currentAdmin?.id}
            onToggleInfluencer={() => handleToggleInfluencer(selectedUser)}
            isTogglingInfluencer={isTogglingInfluencer}
            onGrant={async (cap, just) => {
              await grantCapability({ userId: selectedUser.id, capability: cap, justification: just });
              // update local selected user
              setSelectedUser((prev) =>
                prev
                  ? {
                      ...prev,
                      capabilities: [...(prev.capabilities || prev.active_capabilities || []), cap as any],
                      active_capabilities: [...(prev.capabilities || prev.active_capabilities || []), cap as any],
                    }
                  : null
              );
            }}
            onRevoke={async (cap, reason) => {
              await revokeCapability({ userId: selectedUser.id, capability: cap, reason });
              setSelectedUser((prev) =>
                prev
                  ? {
                      ...prev,
                      capabilities: (prev.capabilities || prev.active_capabilities || []).filter((c) => c !== cap),
                      active_capabilities: (prev.capabilities || prev.active_capabilities || []).filter((c) => c !== cap),
                    }
                  : null
              );
            }}
            onClose={() => setSelectedUser(null)}
          />
        )}
      </div>
    </AdminGuard>
  );
}
