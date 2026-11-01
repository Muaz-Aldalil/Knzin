/**
 * Full-Stack Performance Optimization Invariants (Feature 038)
 *
 * Verifies:
 * 1. Smart Adaptive Live-Draw Sync Policy (Locked Owner Decision A2):
 *    - 4s (4000ms) on /draws & /raffle OR whenever any active draw countdown is <= 5 minutes (300s) or live spin is active
 *    - 30s (30000ms) on all other visible pages
 *    - null (paused, 0 requests) when tab is hidden or browser is offline
 * 2. Non-admin `/admin/me` probe suppression (`shouldProbeAdminCapabilities`) without client-side auth escalation
 * 3. Zero-waterfall SSR `<HydrationBoundary>` in `app/[locale]/page.tsx` + `server-catalog.ts`
 * 4. Closed-drawer lazy data & JS chunk loading (`HeaderHUD.tsx`, `AdminShell.tsx`, `TicketLedgerDrawer.tsx`, `CatalogClientView.tsx`, `InstallPwaModal.tsx`)
 * 5. Public visual 24h edge/Nginx caching vs. strictly `private, no-store, max-age=0` + `Content-Disposition: inline` protected lesson media (Locked Owner Decision A3)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FAST_LIVE_BELT_POLL_MS,
  IDLE_LIVE_BELT_POLL_MS,
  resolveLiveBeltPollIntervalMs,
} from '../components/draws/LiveDrawImminentNotifier';
import { shouldProbeAdminCapabilities } from '../hooks/admin/useAdminAccess';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(srcRoot, '..', '..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
}

describe('Feature 038: Full-Stack Performance Optimization Invariants', () => {
  it('1. Enforces Smart Adaptive Live-Draw Sync intervals (4s on /draws or <= 300s countdown, 30s elsewhere, paused when hidden/offline)', () => {
    const nowMs = Date.parse('2026-11-01T15:00:00.000Z');
    const farDraw = [{ ends_at: '2026-11-01T19:00:00.000Z', status: 'active' }]; // 4h away
    const nearDraw = [{ ends_at: '2026-11-01T15:04:30.000Z', status: 'active' }]; // 270s (<= 300s) away

    assert.equal(
      resolveLiveBeltPollIntervalMs({
        pathname: '/draws',
        activeDraws: farDraw,
        nowMs,
        isVisible: true,
        isOnline: true,
      }),
      FAST_LIVE_BELT_POLL_MS,
      'Must poll every 4s on /draws'
    );

    assert.equal(
      resolveLiveBeltPollIntervalMs({
        pathname: '/ar/raffle',
        activeDraws: farDraw,
        nowMs,
        isVisible: true,
        isOnline: true,
      }),
      FAST_LIVE_BELT_POLL_MS,
      'Must poll every 4s on /raffle'
    );

    assert.equal(
      resolveLiveBeltPollIntervalMs({
        pathname: '/',
        activeDraws: nearDraw,
        nowMs,
        isVisible: true,
        isOnline: true,
      }),
      FAST_LIVE_BELT_POLL_MS,
      'Must switch to 4s fast sync on any page when an active draw is within <= 5 minutes (300s)'
    );

    assert.equal(
      resolveLiveBeltPollIntervalMs({
        pathname: '/courses/mobile-repair',
        activeDraws: farDraw,
        nowMs,
        isVisible: true,
        isOnline: true,
      }),
      IDLE_LIVE_BELT_POLL_MS,
      'Must throttle to 30s lightweight check on non-draw pages when no draw is within 5 minutes'
    );

    assert.equal(
      resolveLiveBeltPollIntervalMs({
        pathname: '/draws',
        activeDraws: nearDraw,
        nowMs,
        isVisible: false,
        isOnline: true,
      }),
      null,
      'Must pause polling completely (null) when browser tab is hidden'
    );

    assert.equal(
      resolveLiveBeltPollIntervalMs({
        pathname: '/draws',
        activeDraws: nearDraw,
        nowMs,
        isVisible: true,
        isOnline: false,
      }),
      null,
      'Must pause polling completely (null) when browser is offline'
    );
  });

  it('2. Suppresses guaranteed-403 /admin/me probes for authenticated non-admin learners while probing admins and legacy sessions', () => {
    assert.equal(shouldProbeAdminCapabilities(null), false, 'Guests without token never probe /admin/me');

    const originalWindow = (globalThis as any).window;
    const originalLocalStorage = (globalThis as any).localStorage;
    const store = new Map<string, string>();

    try {
      (globalThis as any).window = {};
      (globalThis as any).localStorage = {
        getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      };

      // Standard learner with authoritative `is_admin: false` on a non-admin device -> skip probe
      store.set('knzin_user', JSON.stringify({ id: 'u1', is_admin: false, isAdmin: false }));
      assert.equal(shouldProbeAdminCapabilities('tok_learner'), false);

      // Admin user (`is_admin: true`) -> must probe `/admin/me` for authoritative capabilities
      store.set('knzin_user', JSON.stringify({ id: 'u2', is_admin: true }));
      assert.equal(shouldProbeAdminCapabilities('tok_admin'), true);

      // Legacy user payload without `is_admin` property -> safe fallback probes `/admin/me`
      store.set('knzin_user', JSON.stringify({ id: 'u3', displayName: 'Legacy' }));
      assert.equal(shouldProbeAdminCapabilities('tok_legacy'), true);
    } finally {
      (globalThis as any).window = originalWindow;
      (globalThis as any).localStorage = originalLocalStorage;
    }
  });

  it('3. Hydrates Catalog, Site-Wide CMS, Active Draws, and Concluded Draws on SSR via HydrationBoundary without client mount waterfalls', () => {
    const landingPage = readRepoFile('frontend/src/app/[locale]/page.tsx');
    const serverCatalog = readRepoFile('frontend/src/lib/server-catalog.ts');
    const useDrawsSrc = readRepoFile('frontend/src/hooks/useDraws.ts');

    assert.ok(
      landingPage.includes('HydrationBoundary') &&
        landingPage.includes('Promise.all') &&
        landingPage.includes('getSiteWideCmsServer()') &&
        landingPage.includes('getActiveDrawsServer()') &&
        landingPage.includes('getConcludedDrawsServer()'),
      'app/[locale]/page.tsx must fetch catalog, CMS, active draws, and concluded draws in parallel and hydrate via HydrationBoundary'
    );

    assert.ok(
      serverCatalog.includes('/content/site-wide') &&
        serverCatalog.includes('/draws/active') &&
        serverCatalog.includes('/draws/concluded'),
      'server-catalog.ts must define cached SSR fetchers for site-wide CMS, active draws, and concluded draws'
    );

    assert.ok(
      !useDrawsSrc.includes('initialDataUpdatedAt: initialData ? undefined : 0'),
      'useDraws.ts must not force initialDataUpdatedAt: 0 which invalidates SSR HydrationBoundary data on mount'
    );
  });

  it('4. Defers closed-drawer API queries and dynamically splits closed overlay chunks while preserving Do-Not-Remove UI locks', () => {
    const headerSrc = readRepoFile('frontend/src/components/layout/HeaderHUD.tsx');
    const adminShellSrc = readRepoFile('frontend/src/components/admin/AdminShell.tsx');
    const ticketHookSrc = readRepoFile('frontend/src/hooks/useLearnerTickets.ts');
    const ticketDrawerSrc = readRepoFile('frontend/src/components/layout/TicketLedgerDrawer.tsx');
    const catalogViewSrc = readRepoFile('frontend/src/components/catalog/CatalogClientView.tsx');
    const pwaModalSrc = readRepoFile('frontend/src/components/pwa/InstallPwaModal.tsx');

    assert.ok(
      headerSrc.includes('useLearnerTickets({ summaryOnly: true })') &&
        ticketHookSrc.includes("['learner', 'tickets', 'summary']") &&
        ticketHookSrc.includes('/user/tickets?summary=1'),
      'HeaderHUD must request isolated summary-only ticket count without polluting full ticket ledger cache'
    );

    assert.ok(
      headerSrc.includes('useNotifications(1, 15, \'all\', true, false)') &&
        adminShellSrc.includes('useNotifications(1, 15, \'all\', Boolean(user), false)'),
      'HeaderHUD and AdminShell must disable paginated notification list fetching while NotificationDrawer is closed'
    );

    assert.ok(
      headerSrc.includes('(isTicketsDrawerOpen || openedDrawers.tickets)') &&
        ticketDrawerSrc.includes('useLearnerTickets({ enableCountdown: isOpen })'),
      'HeaderHUD must lazy-mount TicketLedgerDrawer only upon first open so full /user/tickets + wallet fetch is deferred until open'
    );

    assert.ok(
      headerSrc.includes("import dynamic from 'next/dynamic'") &&
        catalogViewSrc.includes("import dynamic from 'next/dynamic'") &&
        pwaModalSrc.includes('if (isStandalone || !isInstallModalOpen)'),
      'Closed drawers/sheets and InstallPwaModal must avoid mounting heavy overlay trees on initial page render'
    );
  });

  it('5. Enforces 24h public visual cache vs private no-store inline headers for protected lesson & KYC media in Nginx and Laravel', () => {
    const nginxConf = readRepoFile('deploy/single-hoster/nginx-unified.conf');
    const publicFallbackCtrl = readRepoFile('backend/app/Http/Controllers/PublicStorageFallbackController.php');
    const protectedStreamCtrl = readRepoFile('backend/app/Http/Controllers/ProtectedMediaStreamController.php');

    assert.ok(
      nginxConf.includes('gzip on;') &&
        nginxConf.includes('public, max-age=86400, stale-while-revalidate=604800') &&
        nginxConf.includes('private, no-store, max-age=0') &&
        nginxConf.includes('Content-Disposition "inline"'),
      'nginx-unified.conf must enable gzip, cache public visuals for 24h, and enforce private no-store inline on protected storage'
    );

    assert.ok(
      publicFallbackCtrl.includes('public, max-age=86400, stale-while-revalidate=604800') &&
        publicFallbackCtrl.includes('private, no-store, max-age=0') &&
        protectedStreamCtrl.includes('private, no-store, max-age=0'),
      'Laravel storage fallback and protected media controllers must enforce identical cache-control boundaries'
    );
  });
});
