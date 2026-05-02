import { APP_CONFIG } from './config';
import {
  DEFAULT_CHAT_STATE,
  type AgeBand,
  type BudgetBand,
  type ChatResponse,
  type ChatState,
  type ComplexityBand,
  type PlayerBand,
  type Slots,
  type Vibe,
} from './types';
import { chipsForSlot, questionForSlot, SLOT_ORDER } from './vibe';
import { llmNextTurn, mergeSlots } from './llm';
import { recommendTop3 } from './recommender';

function isSlotFilled(
  state: ChatState,
  slot: (typeof SLOT_ORDER)[number],
): boolean {
  if (slot === 'vibes') return state.answered.vibes;
  if (slot === 'complexity')
    return state.slots.allowHeavy || state.answered.complexity;
  return state.answered[slot];
}

function firstMissingSlot(
  state: ChatState,
): (typeof SLOT_ORDER)[number] | null {
  for (const slot of SLOT_ORDER) {
    if (!isSlotFilled(state, slot)) return slot;
  }
  return null;
}

function applyChipAnswer(state: ChatState, value: string) {
  const v = value.trim();

  // Map special allowHeavy chip.
  if (v === 'allowHeavy') {
    state.slots.allowHeavy = true;
    state.answered.complexity = true;
    state.pendingSlot = null;
    return;
  }

  // Apply chips relative to the current pending slot.
  const pending = state.pendingSlot;
  if (pending) {
    if (v === 'unknown') {
      state.answered[pending] = true;
      state.pendingSlot = null;
      return;
    }

    if (pending === 'budget') {
      const budgetValues: BudgetBand[] = [
        'under25',
        '25-50',
        '50-80',
        '80plus',
      ];
      if (budgetValues.includes(v as BudgetBand)) {
        state.slots.budget = v as BudgetBand;
        state.answered.budget = true;
        state.pendingSlot = null;
      }
      return;
    }

    if (pending === 'players') {
      const playerValues: PlayerBand[] = ['2', '3-4', '5plus', 'varies'];
      if (playerValues.includes(v as PlayerBand)) {
        state.slots.players = v as PlayerBand;
        state.answered.players = true;
        state.pendingSlot = null;
      }
      return;
    }

    if (pending === 'playtime') {
      const playtimeValues: Array<Slots['playtime']> = [
        'under30',
        '30-60',
        '60-90',
        '90plus',
      ];
      if (playtimeValues.includes(v as Slots['playtime'])) {
        state.slots.playtime = v as Slots['playtime'];
        state.answered.playtime = true;
        state.pendingSlot = null;
      }
      return;
    }

    if (pending === 'age') {
      const ageValues: AgeBand[] = ['kids', 'teens', 'adults'];
      if (ageValues.includes(v as AgeBand)) {
        state.slots.age = v as AgeBand;
        state.answered.age = true;
        state.pendingSlot = null;
      }
      return;
    }

    if (pending === 'vibes') {
      const vibeValues: Vibe[] = [
        'party',
        'strategic',
        'cooperative',
        'mystery',
        'cozy',
        'competitive',
      ];

      if (v.startsWith('vibes:')) {
        const raw = v.slice('vibes:'.length);
        const picked = raw
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
          .filter((x): x is Vibe => vibeValues.includes(x as Vibe));

        state.slots.vibes = Array.from(new Set(picked)).slice(0, 2);
        state.answered.vibes = true;
        state.pendingSlot = null;
        return;
      }

      if (v === 'continue') {
        // Allow 0–2 selections; explicit Continue is how the user moves on.
        state.answered.vibes = true;
        state.pendingSlot = null;
        return;
      }

      if (vibeValues.includes(v as Vibe)) {
        const vibe = v as Vibe;
        if (!state.slots.vibes.includes(vibe)) {
          state.slots.vibes = [...state.slots.vibes, vibe].slice(0, 2);
        }
      }
      return;
    }

    if (pending === 'complexity') {
      const complexityValues: ComplexityBand[] = ['simple', 'medium'];
      if (complexityValues.includes(v as ComplexityBand)) {
        state.slots.complexity = v as ComplexityBand;
        state.answered.complexity = true;
        state.pendingSlot = null;
      }
      return;
    }
  }
}

function applyAnsweredFromSlots(state: ChatState) {
  const s = state.slots;
  if (s.budget !== 'unknown') state.answered.budget = true;
  if (s.players !== 'unknown') state.answered.players = true;
  if (s.playtime !== 'unknown') state.answered.playtime = true;
  if (s.age !== 'unknown') state.answered.age = true;
  if (s.vibes.length > 0) state.answered.vibes = true;
  if (s.allowHeavy || s.complexity !== 'unknown')
    state.answered.complexity = true;
}

export async function nextChatTurn(args: {
  state: ChatState | null;
  userMessage: string;
}): Promise<ChatResponse> {
  const state: ChatState = args.state
    ? structuredClone(args.state)
    : structuredClone(DEFAULT_CHAT_STATE);

  // If the user tapped a chip, we can apply it deterministically.
  applyChipAnswer(state, args.userMessage);

  // LLM extraction (best-effort) for free text.
  const llm = await llmNextTurn({ state, userMessage: args.userMessage });
  if (llm?.extracted) {
    state.slots = mergeSlots(state.slots, llm.extracted as Partial<Slots>);
    applyAnsweredFromSlots(state);
  }

  // Decide next step.
  const missing = firstMissingSlot(state);
  const done =
    missing == null || state.questionsAsked >= APP_CONFIG.maxQuestions;

  if (done) {
    state.pendingSlot = null;
    const recommendations = await recommendTop3(state.slots);
    return {
      kind: 'recommendations',
      state,
      assistantMessage:
        'Here are 3 gift-safe picks with tradeoffs. (Prices vary by edition/seller.)',
      recommendations,
    };
  }

  // If we're still in a multi-click vibe selection, don't count it as a new question.
  const isContinuingVibes =
    state.pendingSlot === 'vibes' && missing === 'vibes';
  if (!isContinuingVibes) state.questionsAsked += 1;

  state.pendingSlot = missing;

  const nextTurnWillHydrateBgg =
    missing === 'complexity' && Boolean(process.env.BGG_TOKEN);

  // Prefer LLM phrasing only if it matches the slot we're actually asking.
  // (When OpenAI is enabled the LLM may suggest asking about a different slot,
  // e.g. englishRequired, which would mismatch our chips.)
  const assistantMessage =
    llm?.nextQuestion && llm?.nextSlot === missing
      ? llm.nextQuestion
      : questionForSlot(missing);
  const chips =
    missing === 'vibes'
      ? [...chipsForSlot(missing), { label: 'Continue', value: 'continue' }]
      : chipsForSlot(missing);

  return {
    kind: 'question',
    state,
    assistantMessage,
    chips,
    meta: {
      nextTurnWillHydrateBgg,
    },
  };
}
