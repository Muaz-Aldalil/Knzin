import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  KSA_TIMEZONE,
  KSA_UTC_OFFSET,
  toKsaDateTimeInputValue,
  ksaDateTimeInputToIso,
  parseKsaDateTimeToMs,
  formatKsaDateYmd,
  formatKsaConcludedDate,
} from '../lib/timezone';
import { formatDate } from '../lib/admin/format';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcRoot = path.resolve(__dirname, '..');

describe('KSA Timezone (Asia/Riyadh, UTC+3) Draw Timer & Admin-Wide Clock Invariants', () => {
  it('1. Converts 10:00 AM KSA <-> 07:00:00.000Z deterministically independent of device OS timezone', () => {
    assert.equal(KSA_TIMEZONE, 'Asia/Riyadh');
    assert.equal(KSA_UTC_OFFSET, '+03:00');

    // Entering "2026-12-01T10:00" in Admin Draw Form always produces 07:00:00.000Z (10:00 AM KSA)
    const isoUtc = ksaDateTimeInputToIso('2026-12-01T10:00');
    assert.equal(isoUtc, '2026-12-01T07:00:00.000Z');

    // Reading "2026-12-01T07:00:00.000Z" back into <input type="datetime-local"> produces "2026-12-01T10:00"
    assert.equal(toKsaDateTimeInputValue('2026-12-01T07:00:00.000Z'), '2026-12-01T10:00');
    assert.equal(toKsaDateTimeInputValue('2026-12-01T10:00:00+03:00'), '2026-12-01T10:00');

    // Naive KSA input passed back into toKsaDateTimeInputValue stays stable without double-shifting
    assert.equal(toKsaDateTimeInputValue('2026-12-01T10:00'), '2026-12-01T10:00');

    // Relative tier duration math (+30d from 10:00 AM KSA preserves 10:00 AM KSA)
    const startMs = parseKsaDateTimeToMs('2026-12-01T10:00');
    const plus30DaysKsa = toKsaDateTimeInputValue(startMs + 30 * 24 * 3600 * 1000);
    assert.equal(plus30DaysKsa, '2026-12-31T10:00');
  });

  it('2. Handles midnight KSA crossover (01:30 AM KSA = 22:30 UTC previous day) across Admin tables, CSV slugs & concluded dates', () => {
    const midnightCrossUtc = '2026-11-30T22:30:00.000Z'; // 2026-12-01 01:30 AM in KSA

    assert.equal(toKsaDateTimeInputValue(midnightCrossUtc), '2026-12-01T01:30');
    assert.equal(formatKsaDateYmd(midnightCrossUtc), '2026-12-01');
    assert.equal(formatKsaConcludedDate(midnightCrossUtc, true), '01 Dec 2026');
    assert.equal(formatKsaConcludedDate(midnightCrossUtc, false), '01 Dec');

    const formattedEn = formatDate(midnightCrossUtc, 'en');
    const formattedAr = formatDate(midnightCrossUtc, 'ar');

    assert.match(formattedEn, /Dec\s+1,\s+2026/i, `Expected Dec 1, 2026 in KSA time, got: ${formattedEn}`);
    assert.match(formattedEn, /1:30/i, `Expected 1:30 AM in KSA time, got: ${formattedEn}`);
    assert.match(formattedAr, /2026/, `Expected Gregorian year 2026 in Arabic Admin date, got: ${formattedAr}`);
    assert.match(formattedAr, /1:30|01:30/, `Expected 01:30 in Arabic Admin date, got: ${formattedAr}`);
  });

  it('3. Locks DrawForm & Quick-Add Draw to KSA timezone with Admin-only KSA indicators while keeping Public Draw UI 100% free of country names (MASTER.md Law 4)', () => {
    const drawFormSrc = fs.readFileSync(path.join(srcRoot, 'components/admin/DrawForm.tsx'), 'utf8');
    const adminDrawsSrc = fs.readFileSync(
      path.join(srcRoot, 'app/[locale]/admin/draws/page.tsx'),
      'utf8'
    );
    const drawCardSrc = fs.readFileSync(path.join(srcRoot, 'components/draws/DrawCard.tsx'), 'utf8');
    const countdownSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/CountdownClock.tsx'),
      'utf8'
    );
    const arenaSrc = fs.readFileSync(path.join(srcRoot, 'components/draws/DrawsArena.tsx'), 'utf8');
    const concludedSrc = fs.readFileSync(
      path.join(srcRoot, 'components/draws/ConcludedDrawsList.tsx'),
      'utf8'
    );

    // Admin DrawForm & Quick-Add must use deterministic KSA conversions (zero browser getTimezoneOffset)
    assert.ok(!drawFormSrc.includes('getTimezoneOffset'), 'DrawForm must not depend on browser getTimezoneOffset()');
    assert.ok(drawFormSrc.includes('ksaDateTimeInputToIso'), 'DrawForm must serialize inputs via ksaDateTimeInputToIso');
    assert.ok(drawFormSrc.includes('بتوقيت السعودية') && drawFormSrc.includes('KSA Time'), 'DrawForm must display bilingual KSA timezone indicator');
    assert.ok(
      adminDrawsSrc.includes('toKsaDateTimeInputValue') &&
        adminDrawsSrc.includes('ksaDateTimeInputToIso'),
      'Admin Quick-Add Active Draw must pre-fill and serialize using KSA timezone helpers'
    );

    // Public Draw surfaces must remain 100% free of country names (MASTER.md Law 4)
    for (const [name, content] of [
      ['DrawCard.tsx', drawCardSrc],
      ['CountdownClock.tsx', countdownSrc],
      ['DrawsArena.tsx', arenaSrc],
      ['ConcludedDrawsList.tsx', concludedSrc],
    ] as const) {
      assert.ok(
        !content.includes('السعودية') && !content.includes('Saudi') && !/\bKSA\b/.test(content),
        `Public component ${name} must not leak country names in UI copy (MASTER.md Law 4)`
      );
    }
  });
});
