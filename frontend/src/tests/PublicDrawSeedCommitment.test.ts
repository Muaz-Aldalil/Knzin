/**
 * Public Draw Seed Commitment Invariants (Feature 008 - Task T115)
 * Verifies that cryptographic seed commitment hashes and revealed proofs
 * are integrated into public consumer draw cards and hero components.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Public Draw Seed Commitment Invariants', () => {
  it('types/draws.ts includes seed_commitment_hash and revealed_server_seed in contracts', () => {
    const filePath = path.resolve(__dirname, '../types/draws.ts');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(
      content.includes('seed_commitment_hash?: string | null;'),
      'DrawItem contract must include optional seed_commitment_hash'
    );
    assert.ok(
      content.includes('revealed_server_seed?: string | null;'),
      'DrawItem contract must include optional revealed_server_seed'
    );
  });

  it('DrawCard.tsx integrates DrawTermsAccordion and does NOT expose Pre-Committed Seed to users', () => {
    const filePath = path.resolve(__dirname, '../components/draws/DrawCard.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(
      content.includes('DrawTermsAccordion'),
      'DrawCard must render DrawTermsAccordion in the restored rich card layout'
    );
    assert.ok(
      !content.includes('<SeedCommitmentBadge'),
      'DrawCard must NOT render SeedCommitmentBadge (Pre-Committed Seed) to public users'
    );
  });

  it('HeroGrandPrizeCountdown.tsx does NOT render SeedCommitmentBadge (Pre-Committed Seed) to users', () => {
    const filePath = path.resolve(__dirname, '../components/draws/HeroGrandPrizeCountdown.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(
      !content.includes('<SeedCommitmentBadge') && !content.includes('SeedCommitmentBadge'),
      'HeroGrandPrizeCountdown must NOT import or render SeedCommitmentBadge (Pre-Committed Seed) on the public homepage'
    );
  });

  it('ConcludedDrawsList.tsx does NOT render SeedCommitmentBadge (Pre-Committed Seed) to users', () => {
    const filePath = path.resolve(__dirname, '../components/draws/ConcludedDrawsList.tsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(
      !content.includes('<SeedCommitmentBadge') && !content.includes('SeedCommitmentBadge'),
      'ConcludedDrawsList must NOT import or render SeedCommitmentBadge (Pre-Committed Seed) on public winner cards'
    );
  });
});
