import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import type { CsvGameRow } from './types';

let cachedRows: CsvGameRow[] | null = null;

function toNumber(value: unknown): number | null {
  if (value === '' || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function toNullableNumber(value: unknown): number | null {
  const n = toNumber(value);
  // In the BGG CSV dump, many fields use 0 as a “missing/unknown” sentinel.
  if (n === 0) return null;
  return n;
}

function toBool(value: unknown): boolean {
  return String(value) === '1' || String(value).toLowerCase() === 'true';
}

export function loadCsvDb(): CsvGameRow[] {
  if (cachedRows) return cachedRows;

  const csvPath = path.join(process.cwd(), '..', 'BGGDatabase.csv');
  const content = fs.readFileSync(csvPath, 'utf-8');
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
    relax_column_count: true,
  }) as Record<string, string>[];

  cachedRows = records.map((r) => ({
    id: Number(r.id),
    name: r.name,
    yearpublished: toNullableNumber(r.yearpublished),
    rank: toNullableNumber(r.rank),
    bayesaverage: toNullableNumber(r.bayesaverage),
    average: toNullableNumber(r.average),
    usersrated: toNullableNumber(r.usersrated),
    is_expansion: toBool(r.is_expansion),
    abstracts_rank: toNullableNumber(r.abstracts_rank),
    cgs_rank: toNullableNumber(r.cgs_rank),
    childrensgames_rank: toNullableNumber(r.childrensgames_rank),
    familygames_rank: toNullableNumber(r.familygames_rank),
    partygames_rank: toNullableNumber(r.partygames_rank),
    strategygames_rank: toNullableNumber(r.strategygames_rank),
    thematic_rank: toNullableNumber(r.thematic_rank),
    wargames_rank: toNullableNumber(r.wargames_rank),
  }));

  return cachedRows;
}
