import test from 'node:test';
import assert from 'node:assert/strict';

import {
  pickCandidateIdsFromCsv,
  playtimeMatches,
  weightCeiling,
  weightMatches,
} from './scoring';
import type { CsvGameRow, Slots } from './types';

function row(partial: Partial<CsvGameRow>): CsvGameRow {
  return {
    id: partial.id ?? 1,
    name: partial.name ?? 'Game',
    yearpublished: partial.yearpublished ?? 2020,
    rank: partial.rank ?? 100,
    bayesaverage: partial.bayesaverage ?? 7,
    average: partial.average ?? 7,
    usersrated: partial.usersrated ?? 1000,
    is_expansion: partial.is_expansion ?? false,
    abstracts_rank: partial.abstracts_rank ?? null,
    cgs_rank: partial.cgs_rank ?? null,
    childrensgames_rank: partial.childrensgames_rank ?? null,
    familygames_rank: partial.familygames_rank ?? null,
    partygames_rank: partial.partygames_rank ?? null,
    strategygames_rank: partial.strategygames_rank ?? null,
    thematic_rank: partial.thematic_rank ?? null,
    wargames_rank: partial.wargames_rank ?? null,
  };
}

test('CSV candidate generation excludes expansions', () => {
  const base = row({
    id: 1,
    name: 'Base',
    is_expansion: false,
    rank: 10,
    bayesaverage: 8,
  });
  const expansion = row({
    id: 2,
    name: 'Expansion',
    is_expansion: true,
    rank: 1,
    bayesaverage: 9,
  });

  const ids = pickCandidateIdsFromCsv([base, expansion], [], [], [], 10);
  assert.ok(ids.includes(1));
  assert.ok(!ids.includes(2));
});

test('weight ceiling enforces simple/medium unless allowHeavy', () => {
  const slotsSimple: Slots = {
    budget: 'unknown',
    players: 'unknown',
    playtime: 'unknown',
    age: 'unknown',
    englishRequired: 'unknown',
    vibes: [],
    keywords: [],
    avoidKeywords: [],
    complexity: 'simple',
    allowHeavy: false,
  };

  const ceilingSimple = weightCeiling(slotsSimple, false);
  assert.equal(ceilingSimple, 2.2);
  assert.equal(weightMatches(2.19, ceilingSimple), true);
  assert.equal(weightMatches(2.21, ceilingSimple), false);

  const slotsMedium: Slots = { ...slotsSimple, complexity: 'medium' };
  const ceilingMedium = weightCeiling(slotsMedium, false);
  assert.equal(ceilingMedium, 2.8);
  assert.equal(weightMatches(2.79, ceilingMedium), true);
  assert.equal(weightMatches(2.81, ceilingMedium), false);

  const slotsAllowHeavy: Slots = { ...slotsSimple, allowHeavy: true };
  const ceilingHeavy = weightCeiling(slotsAllowHeavy, false);
  assert.equal(ceilingHeavy, null);
  assert.equal(weightMatches(4.5, ceilingHeavy), true);
});

test('playtime band matching works', () => {
  assert.equal(playtimeMatches('unknown', 45), true);
  assert.equal(playtimeMatches('under30', 20), true);
  assert.equal(playtimeMatches('under30', 45), false);
  assert.equal(playtimeMatches('30-60', 45), true);
  assert.equal(playtimeMatches('60-90', 45), false);
  assert.equal(playtimeMatches('90plus', 120), true);
});
