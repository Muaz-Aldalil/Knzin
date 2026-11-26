/**
 * Admin Section Plain-Language Summary Invariants Test Suite
 *
 * Verifies:
 * 1. 100% route coverage across every admin page on disk (excluding /admin/login).
 * 2. 100% coverage across every sidebar item and sub-item in ADMIN_NAV_GROUPS.
 * 3. Bilingual plain-language completeness (AR + EN title, summary, and 2-3 actions).
 * 4. KNZiN brand & compliance laws (USD-only, zero country names, zero lottery framing).
 * 5. Dynamic route matching (/courses/[id], /draws/[id]) and query/trailing-slash normalization.
 * 6. Component UI invariants (collapsed by default, RTL logical CSS, zero monochrome tint soup, mounted in AdminShell).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ADMIN_SECTION_SUMMARIES,
  normalizeAdminPathname,
  resolveAdminSectionSummary,
} from '../lib/admin/section-summaries';
import { ADMIN_NAV_GROUPS } from '../lib/admin/nav';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '../..');
const adminAppRoot = path.join(frontendRoot, 'src', 'app', '[locale]', 'admin');

function collectAdminRoutePatterns(dir: string, basePrefix = '/admin'): string[] {
  const routes: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      routes.push(...collectAdminRoutePatterns(fullPath, `${basePrefix}/${entry.name}`));
    } else if (entry.isFile() && entry.name === 'page.tsx') {
      routes.push(basePrefix);
    }
  }
  return routes.sort();
}

describe('Admin Section Summaries — Complete Route Coverage', () => {
  it('covers 100% of admin pages on disk (excluding /admin/login)', () => {
    const diskRoutes = collectAdminRoutePatterns(adminAppRoot).filter(
      (route) => route !== '/admin/login'
    );

    assert.ok(diskRoutes.length >= 42, `Expected at least 42 admin routes, found ${diskRoutes.length}`);

    for (const routePattern of diskRoutes) {
      assert.ok(
        ADMIN_SECTION_SUMMARIES[routePattern],
        `Missing summary registry entry for admin route: ${routePattern}`
      );

      // Verify live pathname resolution in both /ar and /en locales (substituting sample IDs for [id])
      const samplePath = routePattern.replace(/\[id\]/g, 'sample-123');
      const resolvedAr = resolveAdminSectionSummary(`/ar${samplePath}`);
      const resolvedEn = resolveAdminSectionSummary(`/en${samplePath}`);

      assert.ok(resolvedAr, `Failed to resolve AR pathname for ${routePattern} (/ar${samplePath})`);
      assert.ok(resolvedEn, `Failed to resolve EN pathname for ${routePattern} (/en${samplePath})`);
      assert.equal(resolvedAr.routePattern, routePattern);
      assert.equal(resolvedEn.routePattern, routePattern);
    }
  });

  it('covers every top-level item and sub-item in ADMIN_NAV_GROUPS', () => {
    for (const group of ADMIN_NAV_GROUPS) {
      if (group.path) {
        assert.ok(
          resolveAdminSectionSummary(`/ar${group.path}`),
          `Missing summary for sidebar group path: ${group.path}`
        );
      }
      if (group.subItems) {
        for (const sub of group.subItems) {
          assert.ok(
            resolveAdminSectionSummary(`/en${sub.path}`),
            `Missing summary for sidebar sub-item path: ${sub.path}`
          );
        }
      }
    }
  });

  it('distinguishes static sibling routes from dynamic [id] routes and excludes non-shell routes', () => {
    assert.equal(resolveAdminSectionSummary('/ar/admin/courses/new')?.id, 'courses_new');
    assert.equal(resolveAdminSectionSummary('/ar/admin/courses/guide')?.id, 'courses_guide');
    assert.equal(resolveAdminSectionSummary('/ar/admin/courses/42')?.id, 'courses_detail');

    assert.equal(resolveAdminSectionSummary('/en/admin/draws/new')?.id, 'draws_new');
    assert.equal(resolveAdminSectionSummary('/en/admin/draws/hall-of-fame')?.id, 'draws_hall_of_fame');
    assert.equal(resolveAdminSectionSummary('/en/admin/draws/media')?.id, 'draws_media');
    assert.equal(resolveAdminSectionSummary('/en/admin/draws/draw-99')?.id, 'draws_detail');

    // Trailing slashes, queries, and hash fragments
    assert.equal(normalizeAdminPathname('/ar/admin/payouts/?tab=pending#top'), '/admin/payouts');
    assert.equal(resolveAdminSectionSummary('/ar/admin/payouts/?tab=pending#top')?.id, 'payouts');

    // Excluded routes
    assert.equal(resolveAdminSectionSummary('/ar/admin/login'), null);
    assert.equal(resolveAdminSectionSummary('/en/admin/login'), null);
    assert.equal(resolveAdminSectionSummary('/ar/courses'), null);
    assert.equal(resolveAdminSectionSummary(''), null);
    assert.equal(resolveAdminSectionSummary(null), null);
  });
});

describe('Admin Section Summaries — Bilingual Quality & KNZiN Brand Laws', () => {
  const entries = Object.values(ADMIN_SECTION_SUMMARIES);

  it('provides unique IDs, non-empty Arabic & English summaries, and 2-3 matching action bullets', () => {
    const seenIds = new Set<string>();

    for (const entry of entries) {
      assert.ok(!seenIds.has(entry.id), `Duplicate summary id: ${entry.id}`);
      seenIds.add(entry.id);

      assert.ok(entry.titleAr.trim().length > 0, `Empty titleAr for ${entry.id}`);
      assert.ok(entry.titleEn.trim().length > 0, `Empty titleEn for ${entry.id}`);
      assert.ok(entry.summaryAr.trim().length >= 25, `Too-short summaryAr for ${entry.id}`);
      assert.ok(entry.summaryEn.trim().length >= 25, `Too-short summaryEn for ${entry.id}`);

      // Arabic text contains Arabic script; English text does not leak Arabic script
      assert.match(entry.titleAr, /[\u0600-\u06FF]/, `titleAr missing Arabic script for ${entry.id}`);
      assert.match(entry.summaryAr, /[\u0600-\u06FF]/, `summaryAr missing Arabic script for ${entry.id}`);
      assert.doesNotMatch(entry.titleEn, /[\u0600-\u06FF]/, `titleEn leaks Arabic script for ${entry.id}`);
      assert.doesNotMatch(entry.summaryEn, /[\u0600-\u06FF]/, `summaryEn leaks Arabic script for ${entry.id}`);

      assert.ok(
        entry.actionsAr.length >= 2 && entry.actionsAr.length <= 3,
        `actionsAr must have 2-3 bullets for ${entry.id}`
      );
      assert.equal(
        entry.actionsAr.length,
        entry.actionsEn.length,
        `AR/EN bullet count mismatch for ${entry.id}`
      );

      for (const bullet of entry.actionsAr) {
        assert.match(bullet, /[\u0600-\u06FF]/, `Arabic bullet missing Arabic script in ${entry.id}`);
      }
      for (const bullet of entry.actionsEn) {
        assert.ok(bullet.trim().length > 10, `Too-short English bullet in ${entry.id}`);
        assert.doesNotMatch(bullet, /[\u0600-\u06FF]/, `English bullet leaks Arabic script in ${entry.id}`);
      }
    }
  });

  it('enforces USD-only, zero country names, and zero lottery/guaranteed-win claims', () => {
    const forbiddenTerms = [
      'العراق',
      'العراقي',
      'السعودية',
      'مصر',
      'iraq',
      'iraqi',
      'saudi',
      'egypt',
      'iqd',
      'د.ع',
      'يانصيب',
      'ربح مضمون',
      'lottery',
      'guaranteed win',
      'guaranteed prize',
    ];

    for (const entry of entries) {
      const combined = [
        entry.titleAr,
        entry.titleEn,
        entry.summaryAr,
        entry.summaryEn,
        ...entry.actionsAr,
        ...entry.actionsEn,
      ]
        .join(' ')
        .toLowerCase();

      for (const term of forbiddenTerms) {
        assert.equal(
          combined.includes(term),
          false,
          `Forbidden term "${term}" found in summary "${entry.id}"`
        );
      }
    }
  });
});

describe('AdminSectionSummary Component & AdminShell Wiring Invariants', () => {
  const componentPath = path.join(frontendRoot, 'src', 'components', 'admin', 'AdminSectionSummary.tsx');
  const shellPath = path.join(frontendRoot, 'src', 'components', 'admin', 'AdminShell.tsx');

  it('renders collapsed by default, respects accessibility & RTL logical CSS, and avoids tint soup', () => {
    const src = fs.readFileSync(componentPath, 'utf8');

    // Collapsed by default + automatically resets on route change via derived section-id state
    assert.ok(
      src.includes('useState<string | null>(null)') && src.includes('openSectionId === summary.id'),
      'Summary bar must start collapsed by default and auto-collapse on section navigation'
    );
    assert.ok(src.includes('aria-expanded={isOpen}'), 'Toggle button must expose aria-expanded');
    assert.ok(src.includes('aria-controls={panelId}'), 'Toggle button must expose aria-controls');
    assert.ok(src.includes('min-h-11'), 'Toggle bar must satisfy 44px minimum touch target');

    // Zero physical directional Tailwind utilities (rtl-logical-guard)
    const physicalClassPattern =
      /\b(pl-|pr-|ml-|mr-|left-|right-|text-left|text-right|border-l-|border-r-|rounded-l-|rounded-r-)/;
    assert.equal(
      physicalClassPattern.test(src),
      false,
      'AdminSectionSummary.tsx must use CSS logical properties only (zero physical directional classes)'
    );

    // Zero monochrome tint-soup backgrounds (MASTER.md Law 2)
    const tintSoupPattern = /\bbg-(primary|blue|amber|emerald|rose|red|accent)(-?\d+)?\/(5|10|12|15|20)\b/;
    assert.equal(
      tintSoupPattern.test(src),
      false,
      'AdminSectionSummary.tsx must not use monochrome tint-soup backgrounds'
    );
  });

  it('is mounted inside AdminShell main area alongside DraftRestoreBanner', () => {
    const shellSrc = fs.readFileSync(shellPath, 'utf8');
    assert.ok(
      shellSrc.includes("import { AdminSectionSummary } from './AdminSectionSummary';"),
      'AdminShell must import AdminSectionSummary'
    );
    assert.ok(
      shellSrc.includes('<AdminSectionSummary />'),
      'AdminShell must render <AdminSectionSummary /> inside <main>'
    );
    assert.ok(
      shellSrc.includes('<DraftRestoreBanner />'),
      'AdminShell must preserve <DraftRestoreBanner />'
    );
  });
});
