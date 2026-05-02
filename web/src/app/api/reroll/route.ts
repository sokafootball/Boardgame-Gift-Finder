import { NextResponse } from 'next/server';
import { z } from 'zod';

import { SlotsSchema } from '@/lib/schemas';
import { recommendReplacement } from '@/lib/recommender';

const BodySchema = z.object({
  slots: SlotsSchema,
  replaceId: z.number().int().positive(),
  currentIds: z.array(z.number().int().positive()).min(1).max(3),
  excludedIds: z.array(z.number().int().positive()).max(200).default([]),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const body = BodySchema.parse(json);

    if (!body.currentIds.includes(body.replaceId)) {
      return NextResponse.json(
        { error: 'Request failed', message: 'replaceId must be in currentIds' },
        { status: 400 },
      );
    }

    const replacement = await recommendReplacement({
      slots: body.slots,
      excludedIds: [...body.excludedIds, body.replaceId],
      currentIds: body.currentIds,
    });

    if (!replacement) {
      return NextResponse.json(
        {
          error: 'No replacement available',
          message: 'Could not find an alternative recommendation',
        },
        { status: 409 },
      );
    }

    return NextResponse.json({ ok: true, replacement });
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
