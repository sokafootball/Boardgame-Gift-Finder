import { NextResponse } from 'next/server';
import { z } from 'zod';
import { nextChatTurn } from '@/lib/orchestrator';
import { ChatStateSchema } from '@/lib/schemas';

const BodySchema = z.object({
  state: ChatStateSchema.nullable().optional(),
  message: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const body = BodySchema.parse(json);

    const result = await nextChatTurn({
      state: body.state ?? null,
      userMessage: body.message,
    });

    return NextResponse.json(result);
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error: 'Request failed',
        message: err instanceof Error ? err.message : String(err),
      },
      { status: 400 },
    );
  }
}
