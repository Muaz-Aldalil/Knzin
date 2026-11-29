import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_ROOT = path.resolve(__dirname, '..');

describe('Protected System Owner (muazaldalil@gmail.com) Access Control Invariants', () => {
  it('defines PROTECTED_OWNER_EMAIL and isProtectedOwnerUser in useAdminUsers.ts', () => {
    const hookPath = path.join(SRC_ROOT, 'hooks/admin/useAdminUsers.ts');
    const source = fs.readFileSync(hookPath, 'utf8');

    assert.ok(
      source.includes("export const PROTECTED_OWNER_EMAIL = 'muazaldalil@gmail.com';"),
      'useAdminUsers.ts must define PROTECTED_OWNER_EMAIL'
    );
    assert.ok(
      source.includes('export function isProtectedOwnerUser('),
      'useAdminUsers.ts must export isProtectedOwnerUser helper'
    );
    assert.ok(
      source.includes('is_protected_owner?: boolean;'),
      'UserItem interface must include is_protected_owner flag'
    );
    assert.ok(
      source.includes("(user.email || '').trim().toLowerCase() === PROTECTED_OWNER_EMAIL"),
      'isProtectedOwnerUser must match muazaldalil@gmail.com case-insensitively'
    );
  });

  it('hides the Manage Access button for the protected owner in AdminUsersPage (desktop & mobile) and blocks modal opening', () => {
    const usersPagePath = path.join(SRC_ROOT, 'app/[locale]/admin/users/page.tsx');
    const source = fs.readFileSync(usersPagePath, 'utf8');

    assert.ok(
      source.includes('if (isProtectedOwnerUser(item))'),
      'AdminUsersPage must guard against opening the access modal for the protected owner'
    );
    assert.ok(
      source.includes('protected-owner-lock-${item.id}'),
      'AdminUsersPage must render non-interactive protected-owner-lock indicator instead of manage-user-caps button'
    );
    assert.ok(
      source.includes('حساب المالك محمي') && source.includes('Protected Owner'),
      'AdminUsersPage must display bilingual Protected Owner label'
    );
    assert.ok(
      source.includes('!isProtectedOwnerUser(selectedUser)') &&
        source.includes('(!isPermanentAdminUser(selectedUser) || isCurrentUserOwner)'),
      'AdminUsersPage must block rendering CapabilityManager for protected owner and for permanent admins viewed by non-owners'
    );
  });

  it('enforces defense-in-depth lock inside CapabilityManager if ever rendered with a protected owner user', () => {
    const capManagerPath = path.join(SRC_ROOT, 'components/admin/CapabilityManager.tsx');
    const source = fs.readFileSync(capManagerPath, 'utf8');

    assert.ok(
      source.includes('const isProtectedOwner = isProtectedOwnerUser(user);'),
      'CapabilityManager must check isProtectedOwnerUser(user)'
    );
    assert.ok(
      source.includes('const isLockedTarget = isSelf || isProtectedOwner || isPermanentAdmin;'),
      'CapabilityManager must lock individual capability mutations when target is protected owner or permanent admin'
    );
    assert.ok(
      source.includes('isOpen={!!revokingCap && !isProtectedOwner && !isPermanentAdmin}'),
      'CapabilityManager must prevent ReasonDialog from opening for protected owner or permanent admin'
    );
  });
});
