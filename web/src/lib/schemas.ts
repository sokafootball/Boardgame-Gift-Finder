import { z } from 'zod';

export const BudgetBandSchema = z.enum([
  'under25',
  '25-50',
  '50-80',
  '80plus',
  'unknown',
]);
export const PlayerBandSchema = z.enum([
  '2',
  '3-4',
  '5plus',
  'varies',
  'unknown',
]);
export const AgeBandSchema = z.enum(['kids', 'teens', 'adults', 'unknown']);
export const ComplexityBandSchema = z.enum(['simple', 'medium', 'unknown']);
export const VibeSchema = z.enum([
  'party',
  'strategic',
  'cooperative',
  'mystery',
  'cozy',
  'competitive',
]);

export const SlotsSchema = z.object({
  budget: BudgetBandSchema,
  players: PlayerBandSchema,
  age: AgeBandSchema,
  englishRequired: z.union([
    z.literal(true),
    z.literal(false),
    z.literal('unknown'),
  ]),
  vibes: z.array(VibeSchema).max(2),
  complexity: ComplexityBandSchema,
  allowHeavy: z.boolean(),
});

export const ChatStateSchema = z.object({
  slots: SlotsSchema,
  questionsAsked: z.number().int().min(0),
  pendingSlot: z
    .enum(['budget', 'players', 'age', 'vibes', 'complexity'])
    .nullable(),
  answered: z.object({
    budget: z.boolean(),
    players: z.boolean(),
    age: z.boolean(),
    vibes: z.boolean(),
    complexity: z.boolean(),
  }),
});
