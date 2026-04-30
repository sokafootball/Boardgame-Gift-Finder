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

export async function recommendTop3(
  slots: Slots,
): Promise<RecommendationCard[]> {
  const csvRows = loadCsvDb();
  const csvById = new Map<number, CsvGameRow>(csvRows.map((r) => [r.id, r]));

  const candidateIds = pickCandidateIdsFromCsv(
    csvRows,
    slots.vibes,
    APP_CONFIG.candidatePoolLimit,
  );

  const idsToHydrate = candidateIds.slice(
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

  const hydrated = Array.from(detailsMap.values());

  // If we cannot fetch details (e.g. missing BGG token or upstream fails), fall back to CSV-only picks.
  if (hydrated.length < 3) {
    const topCsv = candidateIds
      .map((id) => csvById.get(id))
      .filter((r): r is CsvGameRow => Boolean(r))
      .slice(0, 3);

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
    .slice(0, 3);

  const chosen = (scored.length >= 3 ? scored : fallback).slice(0, 10);
  const top3Ids = chosen.slice(0, 3).map((g) => g.id);

  const explain = await llmExplainTop3({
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
    top3Ids,
  });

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

  const cards: RecommendationCard[] = top3Ids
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

  // Ensure exactly 3.
  return cards.slice(0, 3);
}
