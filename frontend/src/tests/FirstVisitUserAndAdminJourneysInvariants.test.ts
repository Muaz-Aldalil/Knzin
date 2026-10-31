/**
 * First-Visit User & Admin Journeys Invariants Test Suite (Feature 015 - Task T4.2)
 *
 * Verifies:
 * 1. Public tour step definitions, educational-promotional business model invariants, and zero lottery framing.
 * 2. Admin tour capability gating (filtered steps per admin permissions).
 * 3. Storage key isolation between public, admin, and contextual tips.
 * 4. DOM stable targeting annotations (data-tour) across catalog, header, admin nav, and admin shell.
 * 5. Replay and link bridges (HowItWorksModal -> public tour, AdminShell -> admin tour).
 * 6. Bilingual parity of "tour" namespace in ar.json and en.json.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PUBLIC_TOUR, PUBLIC_TOUR_STORAGE_KEY } from '../lib/tours/public-tour.js';
import { ADMIN_TOUR, ADMIN_TOUR_STORAGE_KEY, getFilteredAdminTourSteps } from '../lib/tours/admin-tour.js';
import { AdminCapability } from '../types/admin.js';
import arMessages from '../../messages/ar.json' with { type: 'json' };
import enMessages from '../../messages/en.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../../..');
const frontendRoot = path.resolve(projectRoot, 'frontend');

describe('User Story 1 & 2: Public Tour Specification & Business Invariants', () => {
  it('defines exactly 4 progressive public steps targeting real DOM elements', () => {
    assert.equal(PUBLIC_TOUR.id, 'public');
    assert.equal(PUBLIC_TOUR.steps.length, 4);

    const stepIds = PUBLIC_TOUR.steps.map((s) => s.id);
    assert.deepEqual(stepIds, [
      'public-hero',
      'public-catalog',
      'public-tickets',
      'public-menu',
    ]);
  });

  it('strictly enforces educational-first model ($2 parts, $10 bundle) and no lottery claims', () => {
    const heroStep = PUBLIC_TOUR.steps.find((s) => s.id === 'public-hero')!;
    const catalogStep = PUBLIC_TOUR.steps.find((s) => s.id === 'public-catalog')!;
    const ticketsStep = PUBLIC_TOUR.steps.find((s) => s.id === 'public-tickets')!;

    // Must mention vocational courses & educational materials
    assert.ok(
      heroStep.descAr.includes('مهني') || heroStep.descAr.includes('تعليمي'),
      'Hero step must emphasize vocational learning'
    );
    assert.ok(
      heroStep.descEn.toLowerCase().includes('vocational') || heroStep.descEn.toLowerCase().includes('educational'),
      'Hero step must emphasize vocational learning in English'
    );

    // Modular parts and full bundle (without hardcoded $2/$10)
    assert.ok(catalogStep.descAr.includes('جزء') && catalogStep.descAr.includes('الحقيبة الشاملة'));
    assert.ok(catalogStep.descEn.toLowerCase().includes('part') && catalogStep.descEn.toLowerCase().includes('bundle'));
    assert.ok(!catalogStep.descAr.includes('2$') && !catalogStep.descAr.includes('10$'));
    assert.ok(!catalogStep.descEn.includes('$2') && !catalogStep.descEn.includes('$10'));

    // Tickets must be framed as complimentary / promotional with course purchase
    assert.ok(
      ticketsStep.descAr.includes('ترويجية') || ticketsStep.descAr.includes('مجانية'),
      'Tickets must be explained as complimentary promotional rewards'
    );
    assert.ok(
      ticketsStep.descEn.toLowerCase().includes('complimentary') || ticketsStep.descEn.toLowerCase().includes('promotional'),
      'Tickets must be explained as complimentary promotional rewards in English'
    );

    // Forbidden phrases: "lottery ticket sales" or "guaranteed win"
    for (const step of PUBLIC_TOUR.steps) {
      assert.equal(step.descAr.includes('بيع يانصيب'), false);
      assert.equal(step.descAr.includes('ربح مضمون'), false);
      assert.equal(step.descEn.toLowerCase().includes('lottery ticket purchase'), false);
      assert.equal(step.descEn.toLowerCase().includes('guaranteed prize'), false);
    }
  });

  it('every public step provides valid Arabic, English, placement, and target selector', () => {
    for (const step of PUBLIC_TOUR.steps) {
      assert.ok(step.targetSelector.startsWith('[data-tour='), 'Target selector must use data-tour attribute');
      assert.ok(step.titleAr.length > 0, 'Arabic title must not be empty');
      assert.ok(step.titleEn.length > 0, 'English title must not be empty');
      assert.ok(step.descAr.length > 0, 'Arabic description must not be empty');
      assert.ok(['top', 'bottom', 'left', 'right', 'auto'].includes(step.placement || 'auto'));
    }
  });
});

describe('User Story 3: Admin Tour Specification & Capability Gating', () => {
  it('defines 5 base admin tour steps targeting operational management controls', () => {
    assert.equal(ADMIN_TOUR.id, 'admin');
    assert.equal(ADMIN_TOUR.steps.length, 5);

    const stepIds = ADMIN_TOUR.steps.map((s) => s.id);
    assert.deepEqual(stepIds, [
      'admin-dashboard',
      'admin-courses',
      'admin-cms',
      'admin-users',
      'admin-guide',
    ]);
  });

  it('filters admin steps strictly by granted capabilities (Zero privilege leakage)', () => {
    // 1. Empty capabilities: only non-gated steps
    const emptyCaps: AdminCapability[] = [];
    const emptySteps = getFilteredAdminTourSteps(emptyCaps);
    assert.deepEqual(
      emptySteps.map((s) => s.id),
      ['admin-dashboard', 'admin-guide']
    );

    // 2. Operator with only manage_platform_settings: gets courses and CMS, but NOT users
    const platformCaps: AdminCapability[] = ['manage_platform_settings'];
    const platformSteps = getFilteredAdminTourSteps(platformCaps);
    assert.deepEqual(
      platformSteps.map((s) => s.id),
      ['admin-dashboard', 'admin-courses', 'admin-cms', 'admin-guide']
    );

    // 3. Operator with only manage_admin_capabilities: gets users, but NOT courses or CMS
    const userAdminCaps: AdminCapability[] = ['manage_admin_capabilities'];
    const userAdminSteps = getFilteredAdminTourSteps(userAdminCaps);
    assert.deepEqual(
      userAdminSteps.map((s) => s.id),
      ['admin-dashboard', 'admin-users', 'admin-guide']
    );

    // 4. Super Admin with all capabilities: gets all 5 steps
    const allCaps: AdminCapability[] = ['manage_platform_settings', 'manage_admin_capabilities'];
    const allSteps = getFilteredAdminTourSteps(allCaps);
    assert.deepEqual(
      allSteps.map((s) => s.id),
      ['admin-dashboard', 'admin-courses', 'admin-cms', 'admin-users', 'admin-guide']
    );
  });
});

describe('User Story 4: Isolated Persistence & Non-Interference Invariants', () => {
  it('verifies TourProvider uses distinct, isolated localStorage keys', () => {
    assert.equal(PUBLIC_TOUR_STORAGE_KEY, 'knzin_public_tour_v1');
    assert.equal(ADMIN_TOUR_STORAGE_KEY, 'knzin_admin_tour_v1');
    assert.notEqual(PUBLIC_TOUR_STORAGE_KEY, ADMIN_TOUR_STORAGE_KEY, 'Storage keys must be completely isolated');

    const providerPath = path.resolve(frontendRoot, 'src/components/tour/TourProvider.tsx');
    assert.ok(fs.existsSync(providerPath));
    const providerContent = fs.readFileSync(providerPath, 'utf8');

    assert.ok(providerContent.includes('PUBLIC_TOUR_STORAGE_KEY'), 'TourProvider must use PUBLIC_TOUR_STORAGE_KEY');
    assert.ok(providerContent.includes('ADMIN_TOUR_STORAGE_KEY'), 'TourProvider must use ADMIN_TOUR_STORAGE_KEY');
    assert.ok(
      providerContent.includes("startTour = useCallback((tourId: 'public' | 'admin')"),
      'startTour must allow explicit tour targeting'
    );
  });

  it('verifies ContextualTip uses namespaced knzin_tip_<id> storage keys', () => {
    const tipPath = path.resolve(frontendRoot, 'src/components/tour/ContextualTip.tsx');
    assert.ok(fs.existsSync(tipPath));
    const tipContent = fs.readFileSync(tipPath, 'utf8');

    assert.ok(tipContent.includes('`knzin_tip_${tipId}`'));
  });
});

describe('Surface Annotations & Target Existence Invariants', () => {
  it('verifies CatalogClientView provides data-tour targets for public tour', () => {
    const catalogPath = path.resolve(frontendRoot, 'src/components/catalog/CatalogClientView.tsx');
    const content = fs.readFileSync(catalogPath, 'utf8');

    assert.ok(content.includes('data-tour="public-hero"'), 'Hero section must have data-tour="public-hero"');
    assert.ok(content.includes('data-tour="public-catalog"'), 'Catalog section must have data-tour="public-catalog"');
  });

  it('verifies HeaderHUD provides data-tour targets and removes manual tour replay trigger', () => {
    const headerPath = path.resolve(frontendRoot, 'src/components/layout/HeaderHUD.tsx');
    const content = fs.readFileSync(headerPath, 'utf8');

    assert.ok(content.includes('data-tour="header-tickets"'), 'Tickets HUD must have data-tour="header-tickets"');
    assert.ok(content.includes('data-tour="header-menu"'), 'User menu HUD must have data-tour="header-menu"');
    assert.ok(!content.includes("startTour('public')"), 'Header dropdown must not contain interactive tour replay trigger');
  });

  it('verifies HowItWorksModal removes the Start Interactive Tour button and retains the Close button (Feature 023 Req 12)', () => {
    const modalPath = path.resolve(frontendRoot, 'src/components/layout/HowItWorksModal.tsx');
    const content = fs.readFileSync(modalPath, 'utf8');

    assert.ok(!content.includes('how-it-works-start-tour'), 'HowItWorksModal must not render how-it-works-start-tour');
    assert.ok(!content.includes('startTour'), 'HowItWorksModal must not call startTour');
    assert.ok(content.includes('onClick={() => onOpenChange(false)}'), 'HowItWorksModal must retain its Close button');
  });

  it('verifies AdminNav provides data-tour targets on operational modules', () => {
    const navPath = path.resolve(frontendRoot, 'src/components/admin/AdminNav.tsx');
    const content = fs.readFileSync(navPath, 'utf8');

    assert.ok(content.includes('data-tour={`admin-nav-${group.id}`}'));
  });

  it('verifies AdminShell preserves first-visit data-tour targets and removes manual replay button', () => {
    const shellPath = path.resolve(frontendRoot, 'src/components/admin/AdminShell.tsx');
    const content = fs.readFileSync(shellPath, 'utf8');

    assert.ok(content.includes('data-tour="admin-sidebar"'), 'Sidebar must have data-tour="admin-sidebar"');
    assert.ok(content.includes('data-tour="admin-sidebar-guide"'), 'Sidebar controls must preserve data-tour="admin-sidebar-guide" for first-visit tour');
    assert.ok(!content.includes("startTour('admin')"), 'AdminShell must not render manual tour replay button');
  });

  it('verifies Course PartModal provides ContextualTip for video toggle and PDF preservation', () => {
    const courseEditPath = path.resolve(frontendRoot, 'src/app/[locale]/admin/courses/[id]/page.tsx');
    const content = fs.readFileSync(courseEditPath, 'utf8');

    assert.ok(content.includes('tipId="course_part_media"'), 'PartModal must render contextual tip for media management');
    assert.ok(content.includes('ContextualTip'), 'PartModal must import and render ContextualTip');
  });
});

describe('Bilingual Localization Synchronization', () => {
  it('ar.json and en.json have 100% key parity in the tour namespace', () => {
    const ar = (arMessages as any).tour;
    const en = (enMessages as any).tour;

    assert.ok(ar, 'ar.json must have tour namespace');
    assert.ok(en, 'en.json must have tour namespace');

    const arKeys = Object.keys(ar).sort();
    const enKeys = Object.keys(en).sort();

    assert.deepEqual(arKeys, enKeys, 'tour translation keys must be 100% synchronized between ar and en');

    // Expected keys
    const requiredKeys = [
      'stepBadge',
      'close',
      'skip',
      'prev',
      'next',
      'finish',
      'interactiveTour',
      'adminTour',
      'startTour',
      'tourCompleted',
      'tourReplay',
    ].sort();

    assert.deepEqual(arKeys, requiredKeys);
  });
});
