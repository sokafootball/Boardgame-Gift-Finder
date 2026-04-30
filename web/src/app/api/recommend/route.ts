import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recommendTop3 } from '@/lib/recommender';
import { SlotsSchema } from '@/lib/schemas';

const BodySchema = z.object({
  slots: SlotsSchema,
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const body = BodySchema.parse(json);

    const recommendations = await recommendTop3(body.slots);
    return NextResponse.json({ recommendations });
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
