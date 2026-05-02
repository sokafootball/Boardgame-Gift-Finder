import { APP_CONFIG } from './config';
import { buildAmazonItSearchUrl, bggGameUrl } from './amazon';
import { getBggGameDetails } from './bgg';
import { loadCsvDb } from './csv-db';
import { filterAndScoreHydrated, pickCandidateIdsFromCsv } from './scoring';
import type {
  BggGameDetails,
  CsvGameRow,
  RecommendationCard,
  Slots,
} from './types';
import { learningCurveLabel } from './vibe';
import { llmExplainTop3 } from './llm';
import { explainFromBgg, explainFromCsv } from './explain';

function hashString(input: string): number {
  // FNV-1a 32-bit
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], rand: () => number): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function seedFromSlots(slots: Slots): number {
  return hashString(JSON.stringify(slots));
}

function pickDiverseIds(
  rankedIds: number[],
  count: number,
  seed: number,
): number[] {
  const pool = rankedIds.slice(0, 500);
  const rand = mulberry32(seed);

  const bands: Array<[number, number]> = [
    [0, 80],
    [80, 250],
    [250, 500],
  ];

  const picks: number[] = [];
  for (const [start, end] of bands) {
    if (picks.length >= count) break;
    const band = pool.slice(start, end);
    for (const id of shuffled(band, rand)) {
      if (!picks.includes(id)) {
        picks.push(id);
        break;
      }
    }
  }

  if (picks.length < count) {
    for (const id of shuffled(pool, rand)) {
      if (!picks.includes(id)) picks.push(id);
      if (picks.length >= count) break;
    }
  }

  return picks.slice(0, count);
}

function toBestFor(g: BggGameDetails, slots: Slots): string {
  const players =
    g.minPlayers != null && g.maxPlayers != null
      ? `${g.minPlayers}–${g.maxPlayers} players`
      : 'Players: Unknown';
  const time = g.playingTime != null ? `${g.playingTime} min` : 'Time: Unknown';
  const curve = learningCurveLabel(
    g.averageWeight,
    slots.complexity,
    slots.allowHeavy,
  );
  return `${players} • ${time} • ${curve}`;
}

async function recommendInternal(
  slots: Slots,
  opts: { count: number; excludedIds?: number[]; allowLlmCopy?: boolean },
): Promise<RecommendationCard[]> {
  const count = Math.max(1, Math.min(opts.count, 20));
  const excluded = new Set((opts.excludedIds ?? []).filter((id) => id > 0));

  const csvRows = loadCsvDb();
  const csvById = new Map<number, CsvGameRow>(csvRows.map((r) => [r.id, r]));

  const candidateIdsAll = pickCandidateIdsFromCsv(
    csvRows,
    slots.vibes,
    slots.keywords,
    slots.avoidKeywords,
    APP_CONFIG.candidatePoolLimit,
  );

  const candidateIds = candidateIdsAll.filter((id) => !excluded.has(id));

  const seed = seedFromSlots(slots);
  const hydratePool = candidateIds.slice(0, 600);
  const head = hydratePool.slice(0, 40);
  const tail = hydratePool.slice(40);
  const idsToHydrate = [...head, ...shuffled(tail, mulberry32(seed))].slice(
    0,
    APP_CONFIG.hydrateMaxGamesPerSession,
  );

  let detailsMap: Map<number, BggGameDetails>;
  try {
    detailsMap = await getBggGameDetails(idsToHydrate, { allowStale: true });
  } catch {
    // If upstream fails and we have no cache, fall back to what we can.
    detailsMap = new Map();
  }

  const hydrated = Array.from(detailsMap.values()).filter(
    (g) => !excluded.has(g.id),
  );

  // If we cannot fetch details (e.g. missing BGG token or upstream fails), fall back to CSV-only picks.
  if (hydrated.length < 3) {
    const fallbackIds = pickDiverseIds(candidateIds, count, seed);
    const topCsv = fallbackIds
      .map((id) => csvById.get(id))
      .filter((r): r is CsvGameRow => Boolean(r))
      .slice(0, count);

    return topCsv.map((r) => {
      const local = explainFromCsv(r, slots);
      const title = r.name;
      return {
        id: r.id,
        title,
        year: r.yearpublished,
        imageUrl: null,
        bestFor: 'Players: Unknown • Time: Unknown • Unknown',
        whyItFits: local.whyItFits,
        tradeoffs: local.tradeoffs,
        learningCurve: 'Unknown',
        minPlayers: null,
        maxPlayers: null,
        playingTime: null,
        minAge: null,
        averageWeight: null,
        amazonItUrl: buildAmazonItSearchUrl(title),
        bggUrl: bggGameUrl(r.id),
      };
    });
  }

  // Relaxation loop: always return 3, never relax player count unless user said varies/unknown.
  const attempts: Array<{ ignoreVibes: boolean; relaxedComplexity: boolean }> =
    [
      { ignoreVibes: false, relaxedComplexity: false },
      { ignoreVibes: true, relaxedComplexity: false },
      { ignoreVibes: true, relaxedComplexity: true },
    ];

  let scored: Array<{ id: number; score: number } & BggGameDetails> = [];
  for (const attempt of attempts) {
    scored = filterAndScoreHydrated(
      csvById,
      hydrated,
      slots,
      attempt.relaxedComplexity,
      attempt.ignoreVibes,
    );
    scored = scored.filter((g) => !excluded.has(g.id));
    if (scored.length >= 3) break;
  }

  const fallback = hydrated
    .filter((g) => {
      // As a last resort, enforce only player count unless user isn't sure.
      if (slots.players === 'unknown' || slots.players === 'varies')
        return true;
      if (g.minPlayers == null || g.maxPlayers == null) return true;
      if (slots.players === '2') return g.minPlayers <= 2 && g.maxPlayers >= 2;
      if (slots.players === '3-4')
        return g.minPlayers <= 3 && g.maxPlayers >= 4;
      if (slots.players === '5plus') return g.maxPlayers >= 5;
      return true;
    })
    .map((g) => ({ ...g, score: 0 }))
    .slice(0, Math.max(10, count * 3));

  const chosen = (scored.length >= 3 ? scored : fallback).slice(
    0,
    Math.max(20, count * 6),
  );
  const topIds = chosen.slice(0, count).map((g) => g.id);

  const shouldUseLlmCopy = Boolean(opts.allowLlmCopy) && count === 3;
  const explain = shouldUseLlmCopy
    ? await llmExplainTop3({
        userSlots: slots,
        candidates: chosen.map((g) => ({
          id: g.id,
          name: g.name,
          year: g.yearPublished,
          minPlayers: g.minPlayers,
          maxPlayers: g.maxPlayers,
          playingTime: g.playingTime,
          minAge: g.minAge,
          averageWeight: g.averageWeight,
          categories: g.categories,
          mechanics: g.mechanics,
        })),
        top3Ids: topIds,
      })
    : null;

  const explainById = new Map<
    number,
    { whyItFits: string[]; tradeoffs: string[] }
  >();
  if (explain?.picks) {
    for (const pick of explain.picks) {
      explainById.set(pick.id, {
        whyItFits: pick.whyItFits,
        tradeoffs: pick.tradeoffs,
      });
    }
  }

  const cards: RecommendationCard[] = topIds
    .map((id) => chosen.find((g) => g.id === id))
    .filter((g): g is (typeof chosen)[number] => Boolean(g))
    .map((g) => {
      const copy = explainById.get(g.id);
      const local = explainFromBgg(g, slots);
      const title = g.name;
      return {
        id: g.id,
        title,
        year: g.yearPublished,
        imageUrl: g.imageUrl ?? g.thumbnailUrl,
        bestFor: toBestFor(g, slots),
        whyItFits: copy?.whyItFits ?? local.whyItFits,
        tradeoffs: copy?.tradeoffs ?? local.tradeoffs,
        learningCurve: learningCurveLabel(
          g.averageWeight,
          slots.complexity,
          slots.allowHeavy,
        ),
        minPlayers: g.minPlayers,
        maxPlayers: g.maxPlayers,
        playingTime: g.playingTime,
        minAge: g.minAge,
        averageWeight: g.averageWeight,
        amazonItUrl: buildAmazonItSearchUrl(title),
        bggUrl: bggGameUrl(g.id),
      };
    });

  // Ensure exact count.
  return cards.slice(0, count);
}

export async function recommendTop3(
  slots: Slots,
): Promise<RecommendationCard[]> {
  return recommendInternal(slots, { count: 3, allowLlmCopy: true });
}

export async function recommendReplacement(args: {
  slots: Slots;
  excludedIds: number[];
  currentIds: number[];
}): Promise<RecommendationCard | null> {
  const exclude = Array.from(
    new Set([...(args.excludedIds ?? []), ...(args.currentIds ?? [])]),
  );
  const candidates = await recommendInternal(args.slots, {
    count: 10,
    excludedIds: exclude,
    allowLlmCopy: false,
  });

  return candidates[0] ?? null;
}
