import type { BggGameDetails, CsvGameRow, Slots, Vibe } from './types';
import { weightCeiling } from './scoring';
import { learningCurveLabel } from './vibe';

function uniq(items: string[]): string[] {
  return Array.from(new Set(items));
}

function clampBullets(items: string[]): string[] {
  return items.filter(Boolean).slice(0, 3);
}

function describePlayerBand(slots: Slots): string | null {
  if (slots.players === '2') return '2 players';
  if (slots.players === '3-4') return '3–4 players';
  if (slots.players === '5plus') return '5+ players';
  return null;
}

function playerCountFacts(g: BggGameDetails): string | null {
  if (g.minPlayers != null && g.maxPlayers != null)
    return `${g.minPlayers}–${g.maxPlayers} players`;
  if (g.minPlayers != null) return `min ${g.minPlayers} players`;
  if (g.maxPlayers != null) return `up to ${g.maxPlayers} players`;
  return null;
}

function vibeNeedles(): Record<Vibe, string[]> {
  return {
    party: ['party', 'real-time', 'acting', 'humor', 'communication'],
    strategic: ['strategy', 'economic', 'civilization', 'area control'],
    cooperative: ['cooperative'],
    mystery: ['deduction', 'mystery', 'investigation', 'hidden roles'],
    cozy: ['family', 'abstract', 'card game', 'tile placement'],
    competitive: ['competitive', 'fighting', 'bidding'],
  };
}

function matchingBggTagsForVibe(
  vibe: Vibe,
  categories: string[],
  mechanics: string[],
): string[] {
  const needles = vibeNeedles()[vibe];
  const tags = [...categories, ...mechanics];
  const matches = tags.filter((t) =>
    needles.some((n) => t.toLowerCase().includes(n)),
  );
  return uniq(matches);
}

function keywordMatchers(keyword: string): string[] {
  const k = keyword.trim().toLowerCase();
  if (!k) return [];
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
    const re = new RegExp(
      `\\b${n.replace(/[-/\\^$*+?.()|[\\]{}]/g, '\\$&')}\\b`,
      'i',
    );
    if (re.test(t)) return true;
  }
  return false;
}

function tagsMatchKeyword(tags: string[], keyword: string): boolean {
  const hay = tags.join(' ').toLowerCase();
  const needles = keywordMatchers(keyword);
  for (const n of needles) {
    if (!n) continue;
    if (n.includes(' ')) {
      if (hay.includes(n)) return true;
      continue;
    }
    const re = new RegExp(
      `\\b${n.replace(/[-/\\^$*+?.()|[\\]{}]/g, '\\$&')}\\b`,
      'i',
    );
    if (re.test(hay)) return true;
  }
  return false;
}

function missingDesiredKeywords(args: {
  title: string;
  tags: string[];
  keywords: string[];
}): string[] {
  const missing: string[] = [];
  for (const kw of args.keywords) {
    const k = kw.trim().toLowerCase();
    if (!k) continue;
    const inTitle = titleMatchesKeyword(args.title, k);
    const inTags = args.tags.length > 0 && tagsMatchKeyword(args.tags, k);
    if (!inTitle && !inTags) missing.push(k);
  }
  return missing;
}

export function explainFromBgg(
  game: BggGameDetails,
  slots: Slots,
): { whyItFits: string[]; tradeoffs: string[] } {
  const why: string[] = [];
  const tradeoffs: string[] = [];

  for (const kw of slots.keywords) {
    const k = kw.trim().toLowerCase();
    if (!k) continue;
    if (titleMatchesKeyword(game.name, k)) {
      why.push(`Theme match: title mentions “${k}”.`);
    }
  }

  const missingKeywords = missingDesiredKeywords({
    title: game.name,
    tags: [...game.categories, ...game.mechanics],
    keywords: slots.keywords,
  });
  if (missingKeywords.length > 0) {
    tradeoffs.push(
      `Theme: couldn’t find “${missingKeywords.slice(0, 2).join('”, “')}” in the title or BGG tags.`,
    );
  }

  const desiredPlayers = describePlayerBand(slots);
  const playerFacts = playerCountFacts(game);
  if (desiredPlayers && playerFacts) {
    why.push(
      `Player count: you wanted ${desiredPlayers}; it supports ${playerFacts}.`,
    );
  } else if (playerFacts) {
    why.push(`Player count: supports ${playerFacts}.`);
  }

  // Vibe match is prioritized (it’s the most “researchy” bit).
  const matchedVibes: Vibe[] = [];
  const unmatchedVibes: Vibe[] = [];
  for (const vibe of slots.vibes) {
    const tags = matchingBggTagsForVibe(vibe, game.categories, game.mechanics);
    if (tags.length === 0) {
      unmatchedVibes.push(vibe);
      continue;
    }
    matchedVibes.push(vibe);
    why.push(`Vibe match: ${vibe} (BGG tags: ${tags.slice(0, 2).join(', ')}).`);
  }

  if (unmatchedVibes.length > 0) {
    if (game.categories.length === 0 && game.mechanics.length === 0) {
      tradeoffs.push(
        `Vibe: couldn’t confirm ${unmatchedVibes.join(', ')} because BGG tags were sparse.`,
      );
    } else {
      tradeoffs.push(
        `Vibe: couldn’t confirm ${unmatchedVibes.join(', ')} from BGG tags.`,
      );
    }
  }

  if (game.playingTime != null) {
    why.push(`Play time: about ${game.playingTime} minutes.`);
  }

  const ceiling = weightCeiling(slots, false);
  if (game.averageWeight != null) {
    const curve = learningCurveLabel(
      game.averageWeight,
      slots.complexity,
      slots.allowHeavy,
    );
    why.push(`Complexity: weight ${game.averageWeight.toFixed(2)} (${curve}).`);

    if (ceiling != null) {
      const margin = ceiling - game.averageWeight;
      if (margin < 0.15 && margin > -0.01) {
        tradeoffs.push('On the upper end of your requested complexity.');
      }
    }
  }

  if (game.minAge != null) {
    const ageLabel =
      slots.age === 'kids'
        ? 'kids'
        : slots.age === 'teens'
          ? 'teens'
          : slots.age === 'adults'
            ? 'adults'
            : null;
    why.push(
      `Age: ${game.minAge}+${ageLabel ? ` (you said ${ageLabel})` : ''}.`,
    );
  }

  // Tradeoffs driven by known fields only.
  if (game.playingTime != null && game.playingTime >= 90) {
    tradeoffs.push(`Longer sessions (~${game.playingTime} min).`);
  }

  const mechanicsLower = game.mechanics.map((m) => m.toLowerCase());
  if (mechanicsLower.some((m) => m.includes('hidden roles'))) {
    tradeoffs.push('Hidden-roles / social-deduction style can be polarizing.');
  }
  if (mechanicsLower.some((m) => m.includes('negotiation'))) {
    tradeoffs.push('Negotiation-heavy; best with a talkative group.');
  }

  if (
    game.categories.length === 0 &&
    game.mechanics.length === 0 &&
    matchedVibes.length > 0
  ) {
    tradeoffs.push('BGG tags were sparse; vibe matching is less certain.');
  }

  // Ensure at least one bullet each.
  if (why.length === 0) {
    why.push('Matches the preferences you shared.');
  }
  if (tradeoffs.length === 0) {
    tradeoffs.push('Availability and editions can vary.');
  }

  return {
    whyItFits: clampBullets(uniq(why)),
    tradeoffs: clampBullets(uniq(tradeoffs)),
  };
}

export function explainFromCsv(
  row: CsvGameRow,
  slots: Slots,
): { whyItFits: string[]; tradeoffs: string[] } {
  const why: string[] = [];

  const missingKeywords = missingDesiredKeywords({
    title: row.name,
    tags: [],
    keywords: slots.keywords,
  });
  const tradeoffs: string[] = [];
  if (missingKeywords.length > 0) {
    tradeoffs.push(
      `Theme: title doesn’t mention “${missingKeywords.slice(0, 2).join('”, “')}” (limited CSV data).`,
    );
  }

  for (const kw of slots.keywords) {
    const k = kw.trim().toLowerCase();
    if (!k) continue;
    if (titleMatchesKeyword(row.name, k)) {
      why.push(`Theme match: title mentions “${k}”.`);
    }
  }

  if (row.rank != null) why.push(`Strong BGG presence (rank #${row.rank}).`);
  if (row.bayesaverage != null)
    why.push(`Well-rated (Bayes avg ${row.bayesaverage.toFixed(2)}).`);

  const vibeHints: Array<{ vibe: Vibe; rank: number | null }> = [
    { vibe: 'party', rank: row.partygames_rank },
    { vibe: 'strategic', rank: row.strategygames_rank },
    { vibe: 'cozy', rank: row.familygames_rank },
    { vibe: 'competitive', rank: row.abstracts_rank },
    { vibe: 'mystery', rank: null },
    { vibe: 'cooperative', rank: null },
  ];

  const unmatchedVibes: Vibe[] = [];
  for (const v of slots.vibes) {
    const match = vibeHints.find((x) => x.vibe === v);
    if (match?.rank != null) {
      why.push(`Good fit for your “${v}” vibe (genre rank #${match.rank}).`);
    } else if (slots.vibes.length > 0) {
      unmatchedVibes.push(v);
    }
  }

  if (why.length === 0 && slots.vibes.length > 0) {
    why.push(`Aligned with your vibe pick(s): ${slots.vibes.join(', ')}.`);
  }

  if (unmatchedVibes.length > 0) {
    tradeoffs.push(
      `Vibe: couldn’t verify ${unmatchedVibes.join(', ')} from CSV genre ranks (limited CSV data).`,
    );
  }

  tradeoffs.push('More details require BGG API access (server token).');
  tradeoffs.push('Prices and availability vary by edition/seller.');

  return {
    whyItFits: clampBullets(
      uniq(why.length ? why : ['A gift-safe pick from the BGG dataset.']),
    ),
    tradeoffs: clampBullets(uniq(tradeoffs)),
  };
}
