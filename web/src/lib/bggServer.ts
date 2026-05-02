import { XMLParser } from 'fast-xml-parser';
import { APP_CONFIG } from './config';
import { TtlCache } from './cache';
import type { BggGameDetails } from './types';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
});

const detailsCache = new TtlCache<BggGameDetails>();

let lastBggRequestAtMs = 0;

function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function toNumber(value: unknown): number | null {
  if (value === '' || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function pickPrimaryName(nameNode: unknown): string {
  const items = asArray<unknown>(nameNode);
  for (const item of items) {
    if (!isRecord(item)) continue;
    const type = item['@_type'];
    if (type === 'primary') {
      const v = item['@_value'];
      if (v != null) return String(v);
      if ('#text' in item) return String(item['#text']);
      return String(item);
    }
    const primary = item['@_primary'];
    if (primary === 'true' || primary === true) {
      if ('#text' in item) return String(item['#text']);
      return String(item);
    }
  }
  const first = items[0];
  if (!first) return 'Unknown';
  if (isRecord(first) && '#text' in first) return String(first['#text']);
  if (isRecord(first) && '@_value' in first) return String(first['@_value']);
  return String(first);
}

function textValue(node: unknown): string | null {
  if (node == null) return null;
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (isRecord(node)) {
    if ('#text' in node) return String(node['#text']);
    if ('@_value' in node) return String(node['@_value']);
  }
  return null;
}

function parseBoardgameNode(node: unknown): BggGameDetails {
  const rec = isRecord(node) ? node : {};
  const id = Number((rec['@_objectid'] ?? rec['@_id'] ?? 0) as unknown);
  const name = pickPrimaryName(rec['name']);

  const imageUrl = textValue(rec['image']);
  const thumbnailUrl = textValue(rec['thumbnail']);

  const yearPublished = toNumber(textValue(rec['yearpublished']));
  const minPlayers = toNumber(textValue(rec['minplayers']));
  const maxPlayers = toNumber(textValue(rec['maxplayers']));
  const playingTime = toNumber(textValue(rec['playingtime']));
  const minAge = toNumber(textValue(rec['minage']));

  const statistics = (
    isRecord(rec['statistics']) ? rec['statistics'] : null
  ) as Record<string, unknown> | null;
  const ratings =
    statistics && isRecord(statistics['ratings'])
      ? (statistics['ratings'] as Record<string, unknown>)
      : null;
  const averageWeightNode = ratings && ratings['averageweight'];
  const weightValue = isRecord(averageWeightNode)
    ? (averageWeightNode['@_value'] ??
      averageWeightNode['value'] ??
      averageWeightNode)
    : averageWeightNode;
  const averageWeight = toNumber(weightValue);

  const linkNodes = asArray(rec['link'] as unknown);
  const categoriesFromLinks = linkNodes
    .filter((l) => isRecord(l) && l['@_type'] === 'boardgamecategory')
    .map((l) => (isRecord(l) ? (l['@_value'] ?? l) : l))
    .map((v) => String(v))
    .filter(Boolean);

  const mechanicsFromLinks = linkNodes
    .filter((l) => isRecord(l) && l['@_type'] === 'boardgamemechanic')
    .map((l) => (isRecord(l) ? (l['@_value'] ?? l) : l))
    .map((v) => String(v))
    .filter(Boolean);

  const categoriesFromLegacy = asArray(rec['boardgamecategory'] as unknown)
    .map((c) => (isRecord(c) ? (c['@_value'] ?? c) : c))
    .map((c) => String(c))
    .filter(Boolean);

  const mechanicsFromLegacy = asArray(rec['boardgamemechanic'] as unknown)
    .map((m) => (isRecord(m) ? (m['@_value'] ?? m) : m))
    .map((m) => String(m))
    .filter(Boolean);

  const categories =
    categoriesFromLinks.length > 0 ? categoriesFromLinks : categoriesFromLegacy;
  const mechanics =
    mechanicsFromLinks.length > 0 ? mechanicsFromLinks : mechanicsFromLegacy;

  return {
    id,
    name,
    yearPublished,
    imageUrl,
    thumbnailUrl,
    minPlayers,
    maxPlayers,
    playingTime,
    minAge,
    averageWeight,
    categories,
    mechanics,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function throttleBggRequests(): Promise<void> {
  const minGapMs = 5000;
  const now = Date.now();
  const sinceLast = now - lastBggRequestAtMs;
  const waitMs = Math.max(0, minGapMs - sinceLast);
  if (waitMs > 0) await sleep(waitMs);
  lastBggRequestAtMs = Date.now();
}

export function parseBggThingXml(xml: string): BggGameDetails[] {
  const parsed = parser.parse(xml);
  const itemsNode = parsed?.items ?? parsed?.boardgames ?? parsed;
  const nodes =
    itemsNode?.item ?? itemsNode?.boardgame ?? itemsNode?.items ?? itemsNode;

  return asArray(nodes)
    .map((n) => parseBoardgameNode(n))
    .filter((d) => Boolean(d.id));
}

async function fetchXml(url: string): Promise<string> {
  const token = process.env.BGG_TOKEN;
  if (!token) {
    throw new Error('Missing BGG_TOKEN env var');
  }

  // BGG XMLAPI2 can occasionally return 202 (queued) or 429 (rate limit).
  // Keep this lightweight and bounded.
  let attempt = 0;
  let delayMs = 250;

  while (attempt < 6) {
    await throttleBggRequests();

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/xml,text/xml;q=0.9,*/*;q=0.1',
      },
      // BGG is an upstream API; we handle caching ourselves.
      cache: 'no-store',
    });

    if (res.status === 202 || res.status === 429 || res.status === 503) {
      attempt += 1;
      await sleep(delayMs);
      delayMs = Math.min(delayMs * 2, 2000);
      continue;
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(
        `BGG request failed (${res.status}): ${body.slice(0, 200)}`,
      );
    }

    return res.text();
  }

  throw new Error('BGG request did not become ready in time');
}

export async function getBggGameDetails(
  ids: number[],
  opts?: { allowStale?: boolean },
): Promise<Map<number, BggGameDetails>> {
  const uniqueIds = Array.from(new Set(ids)).filter((id) => id > 0);
  const results = new Map<number, BggGameDetails>();

  const missing: number[] = [];
  for (const id of uniqueIds) {
    const cached = detailsCache.get(`details:${id}`, {
      allowStale: opts?.allowStale,
    });
    if (cached) results.set(id, cached);
    else missing.push(id);
  }

  const maxToFetch = APP_CONFIG.hydrateMaxGamesPerSession;
  const toFetch = missing.slice(0, maxToFetch);

  const batches: number[][] = [];
  for (let i = 0; i < toFetch.length; i += APP_CONFIG.hydrateMaxIdsPerRequest) {
    batches.push(toFetch.slice(i, i + APP_CONFIG.hydrateMaxIdsPerRequest));
  }

  const limitedBatches = batches.slice(
    0,
    APP_CONFIG.hydrateMaxRequestsPerSession,
  );

  for (const batch of limitedBatches) {
    const url = `https://boardgamegeek.com/xmlapi2/thing?id=${batch.join(',')}&stats=1`;
    const xml = await fetchXml(url);
    const detailsList = parseBggThingXml(xml);

    for (const details of detailsList) {
      if (!details.id) continue;

      detailsCache.set(
        `details:${details.id}`,
        details,
        APP_CONFIG.cache.detailsTtlMs,
      );
      results.set(details.id, details);
    }
  }

  return results;
}
