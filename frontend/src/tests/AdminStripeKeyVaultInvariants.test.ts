import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Protected-Owner Stripe Key Vault UI & Security Invariants', () => {
  it('Admin settings page mounts SettingsForm for manage_platform_settings and StripeKeyVaultCard independently for authorized payment gateway admins', () => {
    const settingsPage = fs.readFileSync(
      path.resolve(__dirname, '../app/[locale]/admin/settings/page.tsx'),
      'utf8'
    );

    assert.ok(
      settingsPage.includes('SettingsForm') &&
        settingsPage.includes('StripeKeyVaultCard') &&
        settingsPage.includes("requiredCapability={['manage_platform_settings', 'manage_payment_gateway']}") &&
        settingsPage.includes('useAdminSettings(canManagePlatformSettings)') &&
        settingsPage.includes("can('manage_payment_gateway')") &&
        settingsPage.includes('canManagePaymentGateway && <StripeKeyVaultCard />'),
      'AdminSettingsPage must gate SettingsForm to manage_platform_settings and render StripeKeyVaultCard independently for Protected Owner, Permanent Admins, or manage_payment_gateway holders'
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
        cardSrc.includes('<div className="relative" dir="ltr">') &&
        cardSrc.includes("type={showKey ? 'text' : 'password'}") &&
        cardSrc.includes("setStripeApiKey('')") &&
        cardSrc.includes("setSecurityAnswer('')"),
      'StripeKeyVaultCard must wrap the LTR Stripe API key input and eye toggle in dir="ltr", use masked write-only password inputs with autocomplete=off, and clear inputs immediately after save'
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
        !cardSrc.includes('bg-rose-500/10') &&
        !cardSrc.includes('bg-amber-500/10'),
      'StripeKeyVaultCard must comply with MASTER.md Law 2 (no monochrome tint soup)'
    );
  });

  it('StripeKeyVaultCard isolates Pause/Resume controls behind ConfirmDialog and CheckoutBottomSheet/user-error handle ERR_PAYMENTS_PAUSED', () => {
    const cardSrc = fs.readFileSync(
      path.resolve(__dirname, '../components/admin/StripeKeyVaultCard.tsx'),
      'utf8'
    );
    const pauseSrc = fs.readFileSync(
      path.resolve(__dirname, '../components/admin/StripeGatewayPauseSection.tsx'),
      'utf8'
    );
    const summarySrc = fs.readFileSync(
      path.resolve(__dirname, '../components/admin/StripeVaultStatusSummary.tsx'),
      'utf8'
    );
    const checkoutSrc = fs.readFileSync(
      path.resolve(__dirname, '../components/checkout/CheckoutBottomSheet.tsx'),
      'utf8'
    );
    const userErrorSrc = fs.readFileSync(
      path.resolve(__dirname, '../lib/user-error.ts'),
      'utf8'
    );

    const formClosePos = cardSrc.indexOf('</form>');
    const pauseZonePos = cardSrc.indexOf('<StripeGatewayPauseSection');

    assert.ok(
      formClosePos > 0 && pauseZonePos > formClosePos,
      'Pause/Resume gateway control zone must sit outside the key-rotation <form> to prevent Enter-key ambiguity'
    );
    assert.ok(
      pauseSrc.includes('ConfirmDialog') &&
        pauseSrc.includes('toggle-stripe-pause-button') &&
        !pauseSrc.includes('window.confirm(') &&
        !pauseSrc.includes('window.alert(') &&
        !/\b(?:ml|mr|pl|pr|left|right)-\d/.test(pauseSrc) &&
        !/\b(?:ml|mr|pl|pr|left|right)-\d/.test(summarySrc),
      'Pause/Resume control must confirm through ConfirmDialog, never use native window.confirm/alert, and keep strict RTL logical classes'
    );
    assert.ok(
      checkoutSrc.includes('/payments/availability') &&
        checkoutSrc.includes('ERR_PAYMENTS_PAUSED') &&
        checkoutSrc.includes('checkout-payments-paused-notice'),
      'CheckoutBottomSheet must check /payments/availability and surface ERR_PAYMENTS_PAUSED cleanly without silent redirect'
    );
    assert.ok(
      userErrorSrc.includes('ERR_PAYMENTS_PAUSED'),
      'user-error.ts must map ERR_PAYMENTS_PAUSED in KNOWN_CODE_COPY for AR/EN localization'
    );
  });
});
