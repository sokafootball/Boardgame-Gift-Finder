import OpenAI from 'openai';
import { z } from 'zod';
import type { ChatState, Slots, Vibe } from './types';
import { SlotsSchema as CanonicalSlotsSchema } from './schemas';
import { normalizeVibes } from './vibe';

const ExtractedSlotsSchema = CanonicalSlotsSchema.partial();

const NextTurnSchema = z.object({
  extracted: ExtractedSlotsSchema,
  nextSlot: z
    .enum([
      'budget',
      'players',
      'playtime',
      'age',
      'englishRequired',
      'vibes',
      'complexity',
      'none',
    ])
    .describe('Which slot to ask next. Use none if ready to recommend.'),
  nextQuestion: z.string().optional(),
  chips: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  notes: z.string().optional(),
});

function openaiClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({
    apiKey,
    baseURL: process.env.OPENAI_BASE_URL,
  });
}

function modelName(): string {
  return process.env.OPENAI_MODEL || 'gpt-4.1-mini';
}

export function mergeSlots(
  stateSlots: Slots,
  extracted: Partial<Slots>,
): Slots {
  const merged: Slots = { ...stateSlots };

  for (const [k, v] of Object.entries(extracted)) {
    if (v === undefined) continue;
    // @ts-expect-error intentional dynamic assignment
    merged[k] = v;
  }

  merged.vibes = normalizeVibes(merged.vibes);

  const normalizeList = (value: unknown): string[] => {
    if (!Array.isArray(value)) return [];
    return Array.from(
      new Set(value.map((k) => String(k).trim().toLowerCase()).filter(Boolean)),
    ).slice(0, 5);
  };

  merged.keywords = normalizeList(merged.keywords);
  merged.avoidKeywords = normalizeList(merged.avoidKeywords);
  if (merged.allowHeavy) {
    // Keep complexity but allowHeavy overrides ceiling.
  }

  return merged;
}

export async function llmNextTurn(args: {
  state: ChatState;
  userMessage: string;
}): Promise<z.infer<typeof NextTurnSchema> | null> {
  const client = openaiClient();
  if (!client) return null;

  const system = `You are an assistant helping a user buy the perfect board game as a gift.

Goals:
- Extract answers from the user's message into structured slots.
- Ask at most one next question.
- Do NOT invent factual game details.
- Keep it short and mobile-friendly.

Slots:
- budget: under25 | 25-50 | 50-80 | 80plus | unknown
- players: 2 | 3-4 | 5plus | varies | unknown
- playtime: under30 | 30-60 | 60-90 | 90plus | unknown
- age: kids | teens | adults | unknown
- englishRequired: true | false | unknown
- vibes: party | strategic | cooperative | mystery | cozy | competitive (max 2)
- keywords: string[] (0-5 short theme words inferred from the user's text; include helpful variants/synonyms)
- avoidKeywords: string[] (0-5 words for explicit dislikes/avoid constraints)
- complexity: simple | medium | unknown
- allowHeavy: boolean (true only if user explicitly wants heavier games)

Return ONLY valid JSON matching this TypeScript shape:
{
  extracted: Partial<Slots>
  nextSlot: 'budget'|'players'|'playtime'|'age'|'englishRequired'|'vibes'|'complexity'|'none'
  nextQuestion?: string
  chips?: Array<{label:string,value:string}>
  notes?: string
}
`;

  const user = `Current state slots: ${JSON.stringify(args.state.slots)}
Questions asked so far: ${args.state.questionsAsked}
User message: ${args.userMessage}`;

  const resp = await client.chat.completions.create({
    model: modelName(),
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    temperature: 0.2,
    response_format: { type: 'json_object' },
  });

  const content = resp.choices[0]?.message?.content;
  if (!content) return null;

  const parsed = NextTurnSchema.safeParse(JSON.parse(content));
  if (!parsed.success) return null;

  // Normalize vibes just in case.
  const extracted = parsed.data.extracted;
  if (extracted.vibes)
    extracted.vibes = normalizeVibes(extracted.vibes) as Vibe[];

  return parsed.data;
}

const ExplanationSchema = z.object({
  picks: z
    .array(
      z.object({
        id: z.number(),
        whyItFits: z.array(z.string()).min(1).max(3),
        tradeoffs: z.array(z.string()).min(1).max(3),
      }),
    )
    .length(3),
  intro: z.string().optional(),
});

export async function llmExplainTop3(args: {
  userSlots: Slots;
  candidates: Array<{
    id: number;
    name: string;
    year: number | null;
    minPlayers: number | null;
    maxPlayers: number | null;
    playingTime: number | null;
    minAge: number | null;
    averageWeight: number | null;
    categories: string[];
    mechanics: string[];
  }>;
  top3Ids: number[];
}): Promise<z.infer<typeof ExplanationSchema> | null> {
  const client = openaiClient();
  if (!client) return null;

  const system = `You write short, helpful recommendation copy for a gift buyer.

Hard rules:
- Only reference factual fields provided in the input.
- Do not invent play time, player count, age, weight, categories or mechanics.
- Write in English.
- Keep bullets short.

Return ONLY valid JSON matching:
{
  picks: Array<{id:number, whyItFits:string[], tradeoffs:string[]}>,
  intro?: string
}
`;

  const user = {
    userSlots: args.userSlots,
    candidates: args.candidates,
    top3Ids: args.top3Ids,
  };

  const resp = await client.chat.completions.create({
    model: modelName(),
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: JSON.stringify(user) },
    ],
    temperature: 0.5,
    response_format: { type: 'json_object' },
  });

  const content = resp.choices[0]?.message?.content;
  if (!content) return null;

  const parsed = ExplanationSchema.safeParse(JSON.parse(content));
  if (!parsed.success) return null;

  return parsed.data;
}
