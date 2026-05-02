import test from 'node:test';
import assert from 'node:assert/strict';

import { explainFromBgg, explainFromCsv } from './explain';
import type { BggGameDetails, CsvGameRow, Slots } from './types';

const baseSlots: Slots = {
  budget: 'unknown',
  players: '3-4',
  playtime: 'unknown',
  age: 'adults',
  englishRequired: 'unknown',
  vibes: ['party'],
  keywords: [],
  avoidKeywords: [],
  complexity: 'simple',
  allowHeavy: false,
};

function bgg(partial: Partial<BggGameDetails>): BggGameDetails {
  return {
    id: partial.id ?? 1,
    name: partial.name ?? 'Game',
    yearPublished: partial.yearPublished ?? 2020,
    imageUrl: partial.imageUrl ?? null,
    thumbnailUrl: partial.thumbnailUrl ?? null,
    minPlayers: partial.minPlayers ?? 3,
    maxPlayers: partial.maxPlayers ?? 8,
    playingTime: partial.playingTime ?? 30,
    minAge: partial.minAge ?? 12,
    averageWeight: partial.averageWeight ?? 1.8,
    categories: partial.categories ?? ['Party Game'],
    mechanics: partial.mechanics ?? ['Hidden Roles'],
  };
}

function csv(partial: Partial<CsvGameRow>): CsvGameRow {
  return {
    id: partial.id ?? 1,
    name: partial.name ?? 'Game',
    yearpublished: partial.yearpublished ?? 2020,
    rank: partial.rank ?? 100,
    bayesaverage: partial.bayesaverage ?? 7.2,
    average: partial.average ?? 7.1,
    usersrated: partial.usersrated ?? 1000,
    is_expansion: partial.is_expansion ?? false,
    abstracts_rank: partial.abstracts_rank ?? null,
    cgs_rank: partial.cgs_rank ?? null,
    childrensgames_rank: partial.childrensgames_rank ?? null,
    familygames_rank: partial.familygames_rank ?? null,
    partygames_rank: partial.partygames_rank ?? 15,
    strategygames_rank: partial.strategygames_rank ?? null,
    thematic_rank: partial.thematic_rank ?? null,
    wargames_rank: partial.wargames_rank ?? null,
  };
}

test('explainFromBgg uses game facts + slot preferences', () => {
  const g = bgg({
    playingTime: 45,
    mechanics: ['Hidden Roles', 'Communication Limits'],
    categories: ['Party Game', 'Deduction'],
  });

  const ex = explainFromBgg(g, baseSlots);
  assert.ok(ex.whyItFits.some((b) => b.includes('Player count')));
  assert.ok(ex.whyItFits.some((b) => b.includes('Play time')));
  assert.ok(ex.whyItFits.some((b) => b.toLowerCase().includes('vibe match')));
  assert.ok(ex.tradeoffs.length >= 1);
});

test('explainFromBgg includes theme match for extracted keywords', () => {
  const g = bgg({ name: 'Exploding Kittens' });
  const ex = explainFromBgg(g, { ...baseSlots, keywords: ['kittens'] });
  assert.ok(ex.whyItFits.some((b) => b.toLowerCase().includes('theme match')));
});

test('explainFromBgg tradeoffs call out missing desired traits', () => {
  const g = bgg({
    name: 'Catan',
    categories: ['Economic'],
    mechanics: ['Trading'],
  });

  const ex = explainFromBgg(g, {
    ...baseSlots,
    vibes: ['cooperative'],
    keywords: ['cats'],
  });

  assert.ok(
    ex.tradeoffs.some((b) => b.toLowerCase().includes('theme:')),
    'expected a theme tradeoff',
  );
  assert.ok(
    ex.tradeoffs.some((b) => b.toLowerCase().includes('vibe:')),
    'expected a vibe tradeoff',
  );
});

test('explainFromBgg differs across different games', () => {
  const g1 = bgg({
    playingTime: 30,
    averageWeight: 1.5,
    mechanics: ['Hidden Roles'],
  });
  const g2 = bgg({
    playingTime: 120,
    averageWeight: 2.7,
    mechanics: ['Negotiation'],
  });

  const e1 = explainFromBgg(g1, baseSlots);
  const e2 = explainFromBgg(g2, baseSlots);

  assert.notDeepEqual(e1, e2);
});

test('explainFromCsv uses rank/ratings so picks are not identical', () => {
  const r1 = csv({ rank: 10, bayesaverage: 8.1, partygames_rank: 5 });
  const r2 = csv({ rank: 250, bayesaverage: 7.0, partygames_rank: 50 });

  const e1 = explainFromCsv(r1, baseSlots);
  const e2 = explainFromCsv(r2, baseSlots);

  assert.notDeepEqual(e1.whyItFits, e2.whyItFits);
});

test('explainFromCsv tradeoffs call out missing desired traits', () => {
  const r = csv({ name: 'Codenames', partygames_rank: 5 });
  const ex = explainFromCsv(r, {
    ...baseSlots,
    vibes: ['mystery'],
    keywords: ['space'],
  });

  assert.ok(ex.tradeoffs.some((b) => b.toLowerCase().includes('theme:')));
  assert.ok(ex.tradeoffs.some((b) => b.toLowerCase().includes('vibe:')));
});
