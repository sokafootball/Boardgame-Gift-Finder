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
    yearpublished: toNumber(r.yearpublished),
    rank: toNumber(r.rank),
    bayesaverage: toNumber(r.bayesaverage),
    average: toNumber(r.average),
    usersrated: toNumber(r.usersrated),
    is_expansion: toBool(r.is_expansion),
    abstracts_rank: toNumber(r.abstracts_rank),
    cgs_rank: toNumber(r.cgs_rank),
    childrensgames_rank: toNumber(r.childrensgames_rank),
    familygames_rank: toNumber(r.familygames_rank),
    partygames_rank: toNumber(r.partygames_rank),
    strategygames_rank: toNumber(r.strategygames_rank),
    thematic_rank: toNumber(r.thematic_rank),
    wargames_rank: toNumber(r.wargames_rank),
  }));

  return cachedRows;
}
