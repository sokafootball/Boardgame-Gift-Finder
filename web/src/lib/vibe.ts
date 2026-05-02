import type { Chip, ComplexityBand, Vibe } from './types';

export const SLOT_ORDER: Array<
  'budget' | 'players' | 'playtime' | 'age' | 'vibes' | 'complexity'
> = ['budget', 'players', 'playtime', 'age', 'vibes', 'complexity'];

export function chipsForSlot(slot: (typeof SLOT_ORDER)[number]): Chip[] {
  switch (slot) {
    case 'budget':
      return [
        { label: 'Under €25', value: 'under25' },
        { label: '€25–50', value: '25-50' },
        { label: '€50–80', value: '50-80' },
        { label: '€80+', value: '80plus' },
        { label: 'Not sure', value: 'unknown' },
      ];
    case 'players':
      return [
        { label: '2', value: '2' },
        { label: '3–4', value: '3-4' },
        { label: '5+', value: '5plus' },
        { label: 'Varies / not sure', value: 'varies' },
      ];
    case 'playtime':
      return [
        { label: 'Under 30 min', value: 'under30' },
        { label: '30–60 min', value: '30-60' },
        { label: '60–90 min', value: '60-90' },
        { label: '90+ min', value: '90plus' },
        { label: 'Not sure', value: 'unknown' },
      ];
    case 'age':
      return [
        { label: 'Kids', value: 'kids' },
        { label: 'Teens', value: 'teens' },
        { label: 'Adults', value: 'adults' },
        { label: 'Not sure', value: 'unknown' },
      ];
    case 'vibes':
      return [
        { label: 'Party / funny', value: 'party' },
        { label: 'Strategic', value: 'strategic' },
        { label: 'Cooperative', value: 'cooperative' },
        { label: 'Mystery / deduction', value: 'mystery' },
        { label: 'Cozy / relaxing', value: 'cozy' },
        { label: 'Competitive', value: 'competitive' },
      ];
    case 'complexity':
      return [
        { label: 'Simple rules', value: 'simple' },
        { label: 'Medium OK', value: 'medium' },
        { label: 'Not sure', value: 'unknown' },
        { label: 'Heavier games are OK', value: 'allowHeavy' },
      ];
    default:
      return [];
  }
}

export function questionForSlot(slot: (typeof SLOT_ORDER)[number]): string {
  switch (slot) {
    case 'budget':
      return 'What budget are you aiming for?';
    case 'players':
      return 'How many people will typically play?';
    case 'playtime':
      return 'How long should a typical session be?';
    case 'age':
      return 'How old is the recipient (roughly)?';
    case 'vibes':
      return 'Pick 0–2 vibes for the game, then press Continue:';
    case 'complexity':
      return 'How complex can it be?';
    default:
      return 'Quick question:';
  }
}

export function normalizeVibes(vibes: string[]): Vibe[] {
  const allowed: Vibe[] = [
    'party',
    'strategic',
    'cooperative',
    'mystery',
    'cozy',
    'competitive',
  ];
  const picked = vibes
    .map((v) => v.trim().toLowerCase())
    .filter((v): v is Vibe => allowed.includes(v as Vibe));
  return Array.from(new Set(picked)).slice(0, 2);
}

export function learningCurveLabel(
  averageWeight: number | null,
  complexity: ComplexityBand,
  allowHeavy: boolean,
): 'Simple' | 'Medium' | 'Heavy' | 'Unknown' {
  if (averageWeight == null) return 'Unknown';
  if (allowHeavy) {
    if (averageWeight <= 2.2) return 'Simple';
    if (averageWeight <= 2.8) return 'Medium';
    return 'Heavy';
  }
  if (complexity === 'simple') return 'Simple';
  if (complexity === 'medium') return 'Medium';
  if (averageWeight <= 2.2) return 'Simple';
  if (averageWeight <= 2.8) return 'Medium';
  return 'Heavy';
}
