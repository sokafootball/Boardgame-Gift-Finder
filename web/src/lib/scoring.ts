import { APP_CONFIG } from './config';
import type {
  AgeBand,
  BggGameDetails,
  CsvGameRow,
  PlayerBand,
  Slots,
  Vibe,
} from './types';

export type RelaxationStep =
  | 'relax-vibe'
  | 'relax-budget'
  | 'relax-complexity'
  | 'relax-playercount';

export function playerCountMatches(
  band: PlayerBand,
  minPlayers: number | null,
  maxPlayers: number | null,
): boolean {
  if (band === 'unknown' || band === 'varies') return true;
  if (minPlayers == null || maxPlayers == null) return true; // unknown; don't hard-fail

  if (band === '2') return minPlayers <= 2 && maxPlayers >= 2;
  if (band === '3-4') return minPlayers <= 3 && maxPlayers >= 4;
  if (band === '5plus') return maxPlayers >= 5;

  return true;
}

export function ageMatches(age: AgeBand, minAge: number | null): boolean {
  if (age === 'unknown') return true;
  if (minAge == null) return true;

  if (age === 'kids') return minAge <= 10;
  if (age === 'teens') return minAge <= 14;
  if (age === 'adults') return minAge <= 18;

  return true;
}

export function weightCeiling(slots: Slots, relaxed: boolean): number | null {
  if (slots.allowHeavy) return null;
  if (slots.complexity === 'simple') return APP_CONFIG.weightCeilings.simple;
  if (slots.complexity === 'medium')
    return relaxed
      ? APP_CONFIG.weightCeilings.medium +
          APP_CONFIG.weightCeilings.mediumRelaxedBump
      : APP_CONFIG.weightCeilings.medium;
  return relaxed ? APP_CONFIG.weightCeilings.medium : null;
}

export function weightMatches(
  averageWeight: number | null,
  ceiling: number | null,
): boolean {
  if (ceiling == null) return true;
  if (averageWeight == null) return true;
  return averageWeight <= ceiling;
}

export function vibeKeywordScore(
  vibes: Vibe[],
  details: BggGameDetails,
): number {
  if (vibes.length === 0) return 0;
  const haystack = [...details.categories, ...details.mechanics]
    .join(' ')
    .toLowerCase();

  const vibeMatchers: Record<Vibe, string[]> = {
    party: ['party', 'real-time', 'acting'],
    strategic: ['strategy', 'economic', 'civilization', 'wargame'],
    cooperative: ['cooperative'],
    mystery: ['deduction', 'mystery', 'investigation'],
    cozy: ['family', 'abstract', 'card game'],
    competitive: ['competitive', 'area control', 'fighting'],
  };

  let score = 0;
  for (const vibe of vibes) {
    const needles = vibeMatchers[vibe];
    for (const needle of needles) {
      if (haystack.includes(needle)) score += 1;
    }
  }

  return score;
}

export function csvVibePriorScore(row: CsvGameRow, vibes: Vibe[]): number {
  if (vibes.length === 0) return 0;

  const scores: number[] = [];
  for (const vibe of vibes) {
    const rank = (() => {
      switch (vibe) {
        case 'party':
          return row.partygames_rank;
        case 'strategic':
          return row.strategygames_rank;
        case 'cozy':
          return row.familygames_rank;
        case 'competitive':
          return row.abstracts_rank;
        case 'mystery':
        case 'cooperative':
          return null;
      }
    })();

    if (rank == null) continue;
    scores.push(1 / Math.max(rank, 1));
  }

  return scores.reduce((a, b) => a + b, 0);
}

export function csvBaseScore(row: CsvGameRow): number {
  // Lower rank is better. If missing, treat as low-priority.
  const rankScore = row.rank != null ? 1 / Math.max(row.rank, 1) : 0;
  const ratingScore = row.bayesaverage != null ? row.bayesaverage / 10 : 0;
  return rankScore * 2 + ratingScore;
}

export function pickCandidateIdsFromCsv(
  rows: CsvGameRow[],
  vibes: Vibe[],
  limit: number,
): number[] {
  const baseGames = rows.filter((r) => !r.is_expansion);

  const scored = baseGames
    .map((r) => ({
      id: r.id,
      score: csvBaseScore(r) + csvVibePriorScore(r, vibes) * 5,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored.map((s) => s.id);
}

export function filterAndScoreHydrated(
  csvById: Map<number, CsvGameRow>,
  hydrated: BggGameDetails[],
  slots: Slots,
  relaxedComplexity: boolean,
  ignoreVibes: boolean,
): Array<{ id: number; score: number } & BggGameDetails> {
  const ceiling = weightCeiling(slots, relaxedComplexity);

  const filtered = hydrated.filter((g) => {
    if (!playerCountMatches(slots.players, g.minPlayers, g.maxPlayers))
      return false;
    if (!ageMatches(slots.age, g.minAge)) return false;
    if (!weightMatches(g.averageWeight, ceiling)) return false;
    return true;
  });

  return filtered
    .map((g) => {
      const csv = csvById.get(g.id);
      const base = csv ? csvBaseScore(csv) : 0;
      const vibeScore = ignoreVibes ? 0 : vibeKeywordScore(slots.vibes, g);
      const weightPenalty =
        ceiling != null && g.averageWeight != null
          ? Math.max(0, g.averageWeight - ceiling)
          : 0;

      return {
        ...g,
        score: base + vibeScore * 0.2 - weightPenalty,
      };
    })
    .sort((a, b) => b.score - a.score);
}
