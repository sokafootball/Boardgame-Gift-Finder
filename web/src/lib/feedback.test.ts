import test from 'node:test';
import assert from 'node:assert/strict';

import { FeedbackEventSchema } from './feedback-schema';

test('feedback schema: requires exactly 3 recommended ids', () => {
  const base = {
    sessionId: '123e4567-e89b-12d3-a456-426614174000',
    helpful: true,
    reasons: [],
    slots: {
      budget: 'unknown',
      players: 'unknown',
      playtime: 'unknown',
      age: 'unknown',
      englishRequired: 'unknown',
      vibes: [],
      keywords: [],
      avoidKeywords: [],
      complexity: 'unknown',
      allowHeavy: false,
    },
    createdAt: new Date().toISOString(),
  };

  assert.equal(
    FeedbackEventSchema.safeParse({ ...base, recommendedIds: [1, 2] }).success,
    false,
  );
  assert.equal(
    FeedbackEventSchema.safeParse({ ...base, recommendedIds: [1, 2, 3] })
      .success,
    true,
  );
  assert.equal(
    FeedbackEventSchema.safeParse({ ...base, recommendedIds: [1, 2, 3, 4] })
      .success,
    false,
  );
});

test('feedback schema: rejects unexpected transcript fields', () => {
  const result = FeedbackEventSchema.safeParse({
    sessionId: '123e4567-e89b-12d3-a456-426614174000',
    helpful: false,
    reasons: ['wrong_vibe'],
    slots: {
      budget: 'unknown',
      players: 'unknown',
      playtime: 'unknown',
      age: 'unknown',
      englishRequired: 'unknown',
      vibes: [],
      keywords: [],
      avoidKeywords: [],
      complexity: 'unknown',
      allowHeavy: false,
    },
    recommendedIds: [1, 2, 3],
    createdAt: new Date().toISOString(),
    transcript: 'please do not store this',
  });

  assert.equal(result.success, false);
});
