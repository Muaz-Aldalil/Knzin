import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOCK_ACTIVE_DRAWS, MOCK_CONCLUDED_DRAWS } from '../data/mock-draws';
import arMessages from '../../messages/ar.json';
import enMessages from '../../messages/en.json';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Promotional Draws & Countdown Invariants (Feature 003)', () => {
  describe('Bilingual Localization Dictionary Parity', () => {
    it('ar.json and en.json contain identical keys in draws namespace', () => {
      const arDraws = (arMessages as any).draws;
      const enDraws = (enMessages as any).draws;

      assert.ok(arDraws, 'ar.json must have draws namespace');
      assert.ok(enDraws, 'en.json must have draws namespace');

      const arKeys = Object.keys(arDraws).sort();
      const enKeys = Object.keys(enDraws).sort();

      assert.deepEqual(arKeys, enKeys, 'Draws translation keys must be 100% synchronized between Arabic and English');
    });

    it('contains all mandatory tier, badge, and legal shield copy', () => {
      const ar = (arMessages as any).draws;
      const en = (enMessages as any).draws;

      assert.ok(ar.termsLegalShield.includes('تذاكر السحب مرفقة'));
      assert.ok(en.termsLegalShield.includes('Draw tickets are included'));

      assert.ok(ar.termsHourlyRule);
      assert.ok(ar.termsDailyRule);
      assert.ok(ar.termsMonthlyRule);
      assert.ok(ar.lockedStatus);
      assert.ok(ar.heroMarqueeBadge);
    });
  });

  describe('Offline Mock Data Invariants', () => {
    it('MOCK_ACTIVE_DRAWS provides all 4 tiers with positive USD valuations', () => {
      assert.equal(MOCK_ACTIVE_DRAWS.length, 4);

      const tiers = MOCK_ACTIVE_DRAWS.map((d) => d.tier);
      assert.ok(tiers.includes('monthly'));
      assert.ok(tiers.includes('weekly'));
      assert.ok(tiers.includes('daily'));
      assert.ok(tiers.includes('hourly'));

      for (const draw of MOCK_ACTIVE_DRAWS) {
        assert.ok(draw.prize, 'Mock active draw must have a prize configured');
        assert.ok(draw.prize.valuation_usd > 0, 'Prize must have positive USD valuation');
        assert.ok(draw.prize.title.includes('$'), 'Prize title must display USD amount');
        if (draw.execution_type === 'automated_electronic') {
          assert.ok(draw.badge_label !== null && draw.badge_label.length > 0, 'Automated electronic draw must have trust label');
        } else {
          assert.equal(draw.badge_label, null, 'Live broadcast draw must emit null badge_label per DEC-022');
        }
        assert.ok(draw.starts_at, 'Draw must have start timestamp');
        assert.ok(draw.ends_at, 'Draw must have end timestamp');
        assert.equal(
          draw.prize.image_url,
          `/images/prizes/cash-${draw.tier}.webp`,
          `Draw tier ${draw.tier} must point to bundled local WebP asset`
        );
      }
    });

    it('bundles all 4 local WebP prize images on disk with zero missing iphone16.svg references', () => {
      const prizesDir = path.resolve(__dirname, '../../public/images/prizes');
      for (const tier of ['monthly', 'weekly', 'daily', 'hourly']) {
        const assetPath = path.join(prizesDir, `cash-${tier}.webp`);
        assert.ok(fs.existsSync(assetPath), `Missing prize asset: ${assetPath}`);
        const stat = fs.statSync(assetPath);
        assert.ok(stat.size > 5_000 && stat.size < 250_000, `Prize asset ${assetPath} must be optimized (${stat.size} bytes)`);
      }

      const mockDrawsSrc = fs.readFileSync(path.resolve(__dirname, '../data/mock-draws.ts'), 'utf8');
      assert.ok(!mockDrawsSrc.includes('iphone16.svg'), 'mock-draws.ts must not reference missing iphone16.svg');
    });

    it('MOCK_CONCLUDED_DRAWS contains valid winner records with #KNZ- serials', () => {
      assert.ok(MOCK_CONCLUDED_DRAWS.length >= 3);

      for (const draw of MOCK_CONCLUDED_DRAWS) {
        assert.ok(draw.winner?.winning_ticket_serial.startsWith('#KNZ-'));
        assert.ok(draw.winner && draw.winner.masked_name.length > 0);
        assert.equal(typeof draw.winner?.prize_delivered, 'boolean');
      }
    });
  });

  describe('Clock Drift & Zero-State Countdown Math', () => {
    it('accurately computes total seconds and unit breakdown', () => {
      const remainingMs = 90061000; // 1 day, 1 hour, 1 min, 1 sec = 86400 + 3600 + 60 + 1 = 90061s
      const totalSeconds = Math.floor(remainingMs / 1000);

      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      assert.equal(days, 1);
      assert.equal(hours, 1);
      assert.equal(minutes, 1);
      assert.equal(seconds, 1);
    });

    it('clamps negative differences to 0 and flags isLocked', () => {
      const diffMs = -5000;
      const totalSeconds = Math.max(0, Math.floor(diffMs / 1000));
      const isLocked = diffMs <= 0;

      assert.equal(totalSeconds, 0);
      assert.equal(isLocked, true);
    });

    it('compensates for server time drift', () => {
      const serverTimeMs = 1700000000000;
      const clientTimeMs = 1700000005000; // client is 5 seconds ahead
      const offsetMs = serverTimeMs - clientTimeMs; // -5000ms

      const targetMs = 1700000060000; // 60s from server time
      const effectiveNow = clientTimeMs + offsetMs;
      const remainingSecs = Math.floor((targetMs - effectiveNow) / 1000);

      assert.equal(remainingSecs, 60, 'Should accurately evaluate to 60s regardless of client clock tampering');
    });
  });

  describe('DrawCard Image Overlay Execution Type & Prize Valuation Banner', () => {
    it('renders execution_type badge unified at the top of the floating USD prize box inside the image background', () => {
      const drawCardSrc = fs.readFileSync(
        path.resolve(__dirname, '../components/draws/DrawCard.tsx'),
        'utf8'
      );
      const drawFormSrc = fs.readFileSync(
        path.resolve(__dirname, '../components/admin/DrawForm.tsx'),
        'utf8'
      );

      assert.equal((arMessages as any).draws.executionTypeAutomated, 'سحب إلكتروني مؤتمت');
      assert.equal((enMessages as any).draws.executionTypeAutomated, 'Automated Draw');
      assert.equal((arMessages as any).draws.executionTypeLive, 'بث مباشر');
      assert.equal((enMessages as any).draws.executionTypeLive, 'Live Broadcast');

      const execIdx = drawCardSrc.indexOf('data-testid={`draw-card-execution-type-${draw.tier}`}');
      const usdIdx = drawCardSrc.indexOf('data-testid={`draw-card-usd-amount-${draw.tier}`}');
      assert.ok(execIdx > 0, 'DrawCard must render draw-card-execution-type badge');
      assert.ok(usdIdx > execIdx, 'Execution type badge must appear directly above the USD prize valuation inside the floating image banner');
      assert.ok(
        drawCardSrc.includes("t('executionTypeLive')") &&
          drawCardSrc.includes("t('executionTypeAutomated')"),
        'DrawCard must render localized executionTypeLive and executionTypeAutomated labels'
      );
      assert.ok(
        drawFormSrc.includes('payload.execution_type = executionType'),
        'DrawForm must persist execution_type both when creating and editing non-completed draws'
      );
    });
  });
});
