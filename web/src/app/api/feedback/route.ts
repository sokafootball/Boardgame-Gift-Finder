import { NextResponse } from 'next/server';

import { FeedbackEventSchema } from '@/lib/feedback-schema';
import { persistFeedbackEvent } from '@/lib/feedback-store.server';

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const event = FeedbackEventSchema.parse(json);

    await persistFeedbackEvent(event);

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Request failed',
        message: err instanceof Error ? err.message : String(err),
      },
      { status: 400 },
    );
  }
}
