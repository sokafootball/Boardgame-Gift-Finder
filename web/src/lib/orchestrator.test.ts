import test from 'node:test';
import assert from 'node:assert/strict';

import { nextChatTurn } from './orchestrator';
import type { ChatState, ChatResponse } from './types';

async function turn(
  state: ChatState | null,
  message: string,
): Promise<ChatResponse> {
  return nextChatTurn({ state, userMessage: message });
}

test('vibes: selecting one vibe does not advance until Continue (or 2 picks)', async () => {
  // Start -> budget
  const t1 = await turn(null, 'hi');
  assert.equal(t1.kind, 'question');
  assert.equal(t1.state.pendingSlot, 'budget');

  // Budget: Not sure -> players
  const t2 = await turn(t1.state, 'unknown');
  assert.equal(t2.kind, 'question');
  assert.equal(t2.state.pendingSlot, 'players');

  // Players -> age
  const t3 = await turn(t2.state, '3-4');
  assert.equal(t3.kind, 'question');
  assert.equal(t3.state.pendingSlot, 'age');

  // Age -> vibes
  const t4 = await turn(t3.state, 'adults');
  assert.equal(t4.kind, 'question');
  assert.equal(t4.state.pendingSlot, 'vibes');
  assert.ok(t4.chips.some((c) => c.value === 'continue'));

  // Pick one vibe: should remain on vibes
  const t5 = await turn(t4.state, 'party');
  assert.equal(t5.kind, 'question');
  assert.equal(t5.state.pendingSlot, 'vibes');
});

test('vibes: Continue advances to complexity once at least one vibe is picked', async () => {
  const t1 = await turn(null, 'hi');
  const t2 = await turn(t1.state, 'unknown');
  const t3 = await turn(t2.state, '2');
  const t4 = await turn(t3.state, 'adults');
  assert.equal(t4.kind, 'question');
  assert.equal(t4.state.pendingSlot, 'vibes');

  const t5 = await turn(t4.state, 'party');
  assert.equal(t5.kind, 'question');
  assert.equal(t5.state.pendingSlot, 'vibes');

  const t6 = await turn(t5.state, 'continue');
  assert.equal(t6.kind, 'question');
  assert.equal(t6.state.pendingSlot, 'complexity');
});

test("'Not sure' advances to the next question", async () => {
  const t1 = await turn(null, 'hi');
  assert.equal(t1.kind, 'question');
  assert.equal(t1.state.pendingSlot, 'budget');

  const t2 = await turn(t1.state, 'unknown');
  assert.equal(t2.kind, 'question');
  assert.equal(t2.state.pendingSlot, 'players');
  assert.equal(t2.state.answered.budget, true);
});

test('chat completes with recommendations in at most 5 questions', async () => {
  const t1 = await turn(null, 'hi');
  const t2 = await turn(t1.state, 'unknown'); // budget
  const t3 = await turn(t2.state, '3-4'); // players
  const t4 = await turn(t3.state, 'adults'); // age
  const t5 = await turn(t4.state, 'party'); // vibes pick (still vibes)
  const t6 = await turn(t5.state, 'continue'); // vibes done -> complexity
  const t7 = await turn(t6.state, 'simple'); // complexity answer -> recommendations

  assert.equal(t7.kind, 'recommendations');
  assert.ok(t7.recommendations.length === 3);
  assert.ok(t7.state.questionsAsked <= 5);
});
