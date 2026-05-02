import { APP_CONFIG } from './config';
import type {
  AgeBand,
  BggGameDetails,
  CsvGameRow,
  PlayerBand,
  PlaytimeBand,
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

export function playtimeMatches(
  band: PlaytimeBand,
  playingTime: number | null,
): boolean {
  if (band === 'unknown') return true;
  if (playingTime == null) return true;

  if (band === 'under30') return playingTime <= 30;
  if (band === '30-60') return playingTime >= 30 && playingTime <= 60;
  if (band === '60-90') return playingTime >= 60 && playingTime <= 90;
  if (band === '90plus') return playingTime >= 90;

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

function keywordMatchers(keyword: string): string[] {
  const k = keyword.trim().toLowerCase();
  if (!k) return [];
  // Basic singular/plural variant for single words.
  if (/^[a-z0-9]+$/i.test(k)) {
    if (k.endsWith('s') && k.length > 3) return [k, k.slice(0, -1)];
    if (!k.endsWith('s') && k.length > 3) return [k, `${k}s`];
  }
  return [k];
}

function titleMatchesKeyword(title: string, keyword: string): boolean {
  const t = title.toLowerCase();
  const needles = keywordMatchers(keyword);
  for (const n of needles) {
    if (!n) continue;
    if (n.includes(' ')) {
      if (t.includes(n)) return true;
      continue;
    }
    // Word-boundary for single tokens reduces false matches (e.g. "catan" vs "cat").
    const re = new RegExp(
      `\\b${n.replace(/[-/\\^$*+?.()|[\\]{}]/g, '\\$&')}\\b`,
      'i',
    );
    if (re.test(t)) return true;
  }
  return false;
}

function tagsMatchKeyword(tags: string, keyword: string): boolean {
  const t = tags.toLowerCase();
  const needles = keywordMatchers(keyword);
  for (const n of needles) {
    if (!n) continue;
    if (n.includes(' ')) {
      if (t.includes(n)) return true;
      continue;
    }
    const re = new RegExp(
      `\\b${n.replace(/[-/\\^$*+?.()|[\\]{}]/g, '\\$&')}\\b`,
      'i',
    );
    if (re.test(t)) return true;
  }
  return false;
}

export function titleKeywordScore(title: string, keywords: string[]): number {
  if (keywords.length === 0) return 0;
  let score = 0;
  for (const raw of keywords) {
    const k = raw.trim().toLowerCase();
    if (!k) continue;
    if (titleMatchesKeyword(title, k)) {
      score += 1.0;
    }
  }
  return score;
}

export function pickCandidateIdsFromCsv(
  rows: CsvGameRow[],
  vibes: Vibe[],
  keywords: string[],
  avoidKeywords: string[],
  limit: number,
): number[] {
  const baseGames = rows.filter((r) => !r.is_expansion);

  const filtered =
    avoidKeywords.length === 0
      ? baseGames
      : baseGames.filter((r) =>
          avoidKeywords.every((k) => !titleMatchesKeyword(r.name, k)),
        );

  const scored = filtered
    .map((r) => ({
      id: r.id,
      score:
        csvBaseScore(r) +
        csvVibePriorScore(r, vibes) * 5 +
        titleKeywordScore(r.name, keywords),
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
    const tags = [...g.categories, ...g.mechanics].join(' ');
    if (slots.avoidKeywords.length > 0) {
      for (const k of slots.avoidKeywords) {
        if (titleMatchesKeyword(g.name, k)) return false;
        if (tagsMatchKeyword(tags, k)) return false;
      }
    }

    if (!playerCountMatches(slots.players, g.minPlayers, g.maxPlayers))
      return false;
    if (!playtimeMatches(slots.playtime, g.playingTime)) return false;
    if (!ageMatches(slots.age, g.minAge)) return false;
    if (!weightMatches(g.averageWeight, ceiling)) return false;
    return true;
  });

  return filtered
    .map((g) => {
      const csv = csvById.get(g.id);
      const base = csv ? csvBaseScore(csv) : 0;
      const vibeScore = ignoreVibes ? 0 : vibeKeywordScore(slots.vibes, g);
      const keywordScore = titleKeywordScore(g.name, slots.keywords);

      let keywordTagBonus = 0;
      if (slots.keywords.length > 0) {
        const tags = [...g.categories, ...g.mechanics].join(' ');
        for (const k of slots.keywords) {
          if (tagsMatchKeyword(tags, k)) keywordTagBonus += 0.25;
        }
      }

      let unknownPenalty = 0;
      const wantsSpecificPlayers =
        slots.players !== 'unknown' && slots.players !== 'varies';
      if (
        wantsSpecificPlayers &&
        (g.minPlayers == null || g.maxPlayers == null)
      ) {
        unknownPenalty += 0.25;
      }
      if (slots.age !== 'unknown' && g.minAge == null) unknownPenalty += 0.1;

      if (slots.playtime !== 'unknown' && g.playingTime == null)
        unknownPenalty += 0.1;

      const wantsComplexity =
        !slots.allowHeavy && slots.complexity !== 'unknown';
      if (wantsComplexity && g.averageWeight == null) unknownPenalty += 0.2;

      if (
        slots.vibes.length > 0 &&
        g.categories.length + g.mechanics.length === 0
      ) {
        unknownPenalty += 0.15;
      }

      if (g.playingTime == null) unknownPenalty += 0.05;

      const weightPenalty =
        ceiling != null && g.averageWeight != null
          ? Math.max(0, g.averageWeight - ceiling)
          : 0;

      return {
        ...g,
        score:
          base +
          vibeScore * 0.2 +
          keywordScore * 0.2 +
          keywordTagBonus -
          weightPenalty -
          unknownPenalty,
      };
    })
    .sort((a, b) => b.score - a.score);
}
