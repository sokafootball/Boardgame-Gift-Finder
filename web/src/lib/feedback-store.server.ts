import 'server-only';

import fs from 'node:fs/promises';
import path from 'node:path';

import type { FeedbackEvent } from './feedback-schema';

function feedbackFilePath(): string {
  // Local dev persistence. On serverless hosts, this may not be writable.
  return path.join(process.cwd(), '.data', 'feedback.jsonl');
}

export async function persistFeedbackEvent(
  event: FeedbackEvent,
): Promise<void> {
  const line = `${JSON.stringify(event)}\n`;
  const filePath = feedbackFilePath();

  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.appendFile(filePath, line, 'utf-8');
  } catch (err) {
    // Best-effort persistence: if FS is read-only (common in serverless), fall back to logs.
    console.warn('Feedback persistence failed; logging instead.', err);
    console.info('feedback_event', event);
  }
}
