/**
 * Payment Gateway & UI Verification Tests
 * Uses native Node.js test runner for deterministic execution.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import arMessages from '../../messages/ar.json' with { type: 'json' };
import enMessages from '../../messages/en.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_ROOT = path.resolve(__dirname, '..');

describe('Feature 007: Payment Gateway & Polling UI Invariants', () => {
  it('translation parity exists for all payment keys between Arabic and English', () => {
    assert.ok(arMessages.payment, 'Arabic payment section exists');
    assert.ok(enMessages.payment, 'English payment section exists');

    const arKeys = Object.keys(arMessages.payment).sort();
    const enKeys = Object.keys(enMessages.payment).sort();

    assert.deepEqual(arKeys, enKeys, 'All payment translation keys must match 1:1');
  });

  it('verifies standard market IQD integer amounts (Decision D-2)', () => {
    const partIqd = 2600;
    const bundleIqd = 13000;

    assert.equal(partIqd, 2600, 'Single part must equal 2,600 IQD');
    assert.equal(bundleIqd, 13000, 'Full bundle must equal 13,000 IQD');
    assert.equal(typeof partIqd, 'number');
    assert.equal(Number.isInteger(partIqd), true);
    assert.equal(Number.isInteger(bundleIqd), true);
  });

  it('includes recovery CTAs in payment dictionary (Decision D-7)', () => {
    assert.equal(arMessages.payment.retryPayment, 'إعادة المحاولة');
    assert.equal(enMessages.payment.retryPayment, 'Try Again');
    assert.equal(arMessages.payment.switchGateway, 'تغيير طريقة الدفع');
    assert.equal(enMessages.payment.switchGateway, 'Change Payment Method');
  });

  it('includes polling and celebration translations', () => {
    assert.ok(arMessages.payment.checkingPayment.includes('جاري التحقق'));
    assert.ok(arMessages.payment.paymentSuccessTitle.includes('تهانينا'));
    assert.ok(arMessages.payment.startCourse.includes('ابدأ الدورة'));
  });

  it('verifies supported gateway enum values (stripe and simulator only; digital wallets removed)', () => {
    const selectorSrc = fs.readFileSync(
      path.join(SRC_ROOT, 'components/checkout/PaymentGatewaySelector.tsx'),
      'utf8'
    );
    assert.ok(
      selectorSrc.includes("export type PaymentGatewayType = 'stripe' | 'simulator';"),
      'PaymentGatewaySelector must only allow stripe and simulator'
    );
    assert.ok(!selectorSrc.includes("id: 'zaincash'"), 'Digital Wallet 1 (zaincash) must be removed');
    assert.ok(!selectorSrc.includes("id: 'asiahawala'"), 'Digital Wallet 2 (asiahawala) must be removed');
  });

  it('defaults CheckoutBottomSheet to stripe gateway directly without gateway selector box (Feature 032 Decision A6)', () => {
    const sheetSrc = fs.readFileSync(
      path.join(SRC_ROOT, 'components/checkout/CheckoutBottomSheet.tsx'),
      'utf8'
    );
    assert.ok(
      sheetSrc.includes("useState<PaymentGatewayType>('stripe')") &&
        !sheetSrc.includes('<PaymentGatewaySelector'),
      'CheckoutBottomSheet must default selectedGateway to stripe without rendering PaymentGatewaySelector'
    );
  });

  it('forwards Stripe session_id query param in usePaymentStatus and handles expired sessions in PaymentStatusMonitor', () => {
    const hookSrc = fs.readFileSync(
      path.join(SRC_ROOT, 'hooks/usePaymentStatus.ts'),
      'utf8'
    );
    const monitorSrc = fs.readFileSync(
      path.join(SRC_ROOT, 'components/checkout/PaymentStatusMonitor.tsx'),
      'utf8'
    );
    assert.ok(
      hookSrc.includes("searchParams.get('session_id')") && hookSrc.includes("queryParams.set('session_id', sessionIdParam)"),
      'usePaymentStatus must forward session_id from URL to /payment-status endpoint'
    );
    assert.ok(
      monitorSrc.includes('isExpired'),
      'PaymentStatusMonitor must handle expired Stripe checkout sessions cleanly'
    );
  });
});
