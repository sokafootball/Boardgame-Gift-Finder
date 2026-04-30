import { z } from 'zod';

import { SlotsSchema } from './schemas';

export const FeedbackReasonSchema = z.enum([
  'too_complex',
  'wrong_vibe',
  'too_long',
  'wrong_player_count',
  'hard_to_find_or_expensive',
  'already_owns_or_too_common',
]);

export const FeedbackEventSchema = z
  .object({
    sessionId: z.string().min(8),
    helpful: z.boolean(),
    reasons: z.array(FeedbackReasonSchema).max(6),
    slots: SlotsSchema,
    recommendedIds: z.array(z.number().int().positive()).length(3),
    createdAt: z.string().datetime(),
    userAgent: z.string().optional(),
  })
  .strict();

export type FeedbackEvent = z.infer<typeof FeedbackEventSchema>;
