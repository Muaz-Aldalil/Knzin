import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Protected-Owner Stripe Key Vault UI & Security Invariants', () => {
  it('Admin settings page mounts StripeKeyVaultCard strictly for is_protected_owner while preserving SettingsForm', () => {
    const settingsPage = fs.readFileSync(
      path.resolve(__dirname, '../app/[locale]/admin/settings/page.tsx'),
      'utf8'
    );

    assert.ok(
      settingsPage.includes('SettingsForm') &&
        settingsPage.includes('StripeKeyVaultCard') &&
        settingsPage.includes('user?.is_protected_owner === true') &&
        settingsPage.includes('isProtectedOwner && <StripeKeyVaultCard />'),
      'AdminSettingsPage must preserve SettingsForm and gate StripeKeyVaultCard strictly to user.is_protected_owner === true'
    );
  });

  it('StripeKeyVaultCard places the Security Question above a single write-only masked Stripe API key input with RTL logical properties and zero tint-soup', () => {
    const cardSrc = fs.readFileSync(
      path.resolve(__dirname, '../components/admin/StripeKeyVaultCard.tsx'),
      'utf8'
    );

    const securityAnswerPos = cardSrc.indexOf('input-stripe-security-answer');
    const stripeKeyPos = cardSrc.indexOf('input-stripe-api-key');

    assert.ok(securityAnswerPos > 0 && stripeKeyPos > 0, 'Both security answer and Stripe key inputs must exist');
    assert.ok(
      securityAnswerPos < stripeKeyPos,
      'Security Question input must render above the Stripe API key input'
    );
    assert.ok(
      cardSrc.includes('autoComplete="off"') &&
        cardSrc.includes("type={showKey ? 'text' : 'password'}") &&
        cardSrc.includes("setStripeApiKey('')") &&
        cardSrc.includes("setSecurityAnswer('')"),
      'StripeKeyVaultCard must use masked write-only password inputs with autocomplete=off and clear inputs immediately after save'
    );
    assert.ok(
      !cardSrc.includes('input-stripe-webhook') && !cardSrc.includes('input-stripe-publishable'),
      'StripeKeyVaultCard must remain strictly a single API key input (no publishable or extra inputs)'
    );
    assert.ok(
      !/\b(?:ml|mr|pl|pr|left|right)-\d/.test(cardSrc),
      'StripeKeyVaultCard must use CSS Logical Properties (ms/me/ps/pe/start/end) with zero physical left/right spacing'
    );
    assert.ok(
      !cardSrc.includes('bg-primary/10') &&
        !cardSrc.includes('bg-emerald-500/10') &&
        !cardSrc.includes('bg-rose-500/10'),
      'StripeKeyVaultCard must comply with MASTER.md Law 2 (no monochrome tint soup)'
    );
  });
});
