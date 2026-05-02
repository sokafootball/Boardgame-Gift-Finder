'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { ChatResponse, ChatState, RecommendationCard } from '@/lib/types';
import type { FeedbackEvent } from '@/lib/feedback-schema';
import { FeedbackReasonSchema } from '@/lib/feedback-schema';
import { Tooltip } from './_components/Tooltip';

type UiMessage = { role: 'assistant' | 'user'; text: string };

async function postChat(
  state: ChatState | null,
  message: string,
): Promise<ChatResponse> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ state, message }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.message || 'Request failed');
  }
  return res.json();
}

async function postFeedback(event: FeedbackEvent): Promise<void> {
  const res = await fetch('/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.message || 'Feedback failed');
  }
}

async function postReroll(args: {
  slots: ChatState['slots'];
  replaceId: number;
  currentIds: number[];
  excludedIds: number[];
}): Promise<RecommendationCard> {
  const res = await fetch('/api/reroll', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.message || 'Reroll failed');
  }
  const json = (await res.json()) as {
    ok: true;
    replacement: RecommendationCard;
  };
  return json.replacement;
}

function getSessionId(): string {
  try {
    const key = 'bg_gift_session_id';
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const fresh = crypto.randomUUID();
    sessionStorage.setItem(key, fresh);
    return fresh;
  } catch {
    return 'unknown-session';
  }
}

function FieldRow(props: { label: string; value: string }) {
  return (
    <div className='flex items-baseline justify-between gap-4 text-sm'>
      <span className='font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400'>
        {props.label}
      </span>
      <span className='text-right font-medium text-zinc-900 dark:text-zinc-50'>
        {props.value}
      </span>
    </div>
  );
}

function RecommendationCardView(props: {
  card: RecommendationCard;
  onAlreadyOwns?: (id: number) => void;
  alreadyOwnsDisabled?: boolean;
  alreadyOwnsLabel?: string;
}) {
  const card = props.card;
  const [imgSrc, setImgSrc] = useState<string>(
    card.imageUrl ?? '/fallback-game.svg',
  );

  return (
    <article className='relative overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950'>
      <div className='absolute inset-0 pointer-events-none'>
        <div className='absolute -left-8 top-6 h-16 w-16 rounded-full border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950' />
        <div className='absolute -right-8 top-6 h-16 w-16 rounded-full border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950' />
        <div className='absolute inset-x-0 top-0 h-1 bg-amber-400/40 dark:bg-amber-500/20' />
      </div>

      <div className='relative p-5'>
        <div className='flex items-start justify-between gap-4'>
          <div className='flex min-w-0 items-start gap-4'>
            <div className='h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/30'>
              <Image
                src={imgSrc}
                alt=''
                width={80}
                height={80}
                sizes='80px'
                className='h-full w-full object-cover'
                onError={() => setImgSrc('/fallback-game.svg')}
              />
            </div>

            <div className='min-w-0'>
              <div className='flex flex-wrap items-center gap-2'>
                <Tooltip content='A “gift-safe” pick is chosen to match your answers (players, time, vibes, complexity) and avoid obvious mismatches. It’s not a guarantee — tastes vary.'>
                  <span className='inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'>
                    Gift-safe
                  </span>
                </Tooltip>
              </div>

              <h3 className='mt-3 text-xl font-semibold leading-snug tracking-tight text-zinc-950 dark:text-zinc-50'>
                {card.title}
                {card.year ? ` (${card.year})` : ''}
              </h3>
              <p className='mt-1 text-sm text-zinc-600 dark:text-zinc-300'>
                {card.bestFor}
              </p>
            </div>
          </div>

          {/* <a
            className='shrink-0 cursor-pointer rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900'
            href={card.bggUrl}
            target='_blank'
            rel='noreferrer'
          >
            BGG
          </a> */}
        </div>

        <div className='mt-4 grid gap-3'>
          <section className='rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/30'>
            <p className='font-mono text-[11px] uppercase tracking-widest text-zinc-600 dark:text-zinc-300'>
              Why it fits
            </p>
            <ul className='mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-800 dark:text-zinc-200'>
              {card.whyItFits.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </section>

          <section className='rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950'>
            <p className='font-mono text-[11px] uppercase tracking-widest text-zinc-600 dark:text-zinc-300'>
              Tradeoffs
            </p>
            <ul className='mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-800 dark:text-zinc-200'>
              {card.tradeoffs.map((t, idx) => (
                <li key={idx}>{t}</li>
              ))}
            </ul>
          </section>

          <section className='rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950'>
            <p className='font-mono text-[11px] uppercase tracking-widest text-zinc-600 dark:text-zinc-300'>
              Facts
            </p>
            <div className='mt-3 space-y-2'>
              <FieldRow
                label='Players'
                value={
                  card.minPlayers != null && card.maxPlayers != null
                    ? `${card.minPlayers}–${card.maxPlayers}`
                    : 'Unknown'
                }
              />
              <FieldRow
                label='Play time'
                value={
                  card.playingTime != null
                    ? `${card.playingTime} min`
                    : 'Unknown'
                }
              />
              <FieldRow
                label='Age'
                value={card.minAge != null ? `${card.minAge}+` : 'Unknown'}
              />
              <FieldRow
                label='Complexity'
                value={
                  card.averageWeight != null
                    ? `${card.learningCurve} (weight ${card.averageWeight.toFixed(2)})`
                    : `${card.learningCurve}`
                }
              />
            </div>
          </section>

          <a
            className='inline-flex w-full cursor-pointer items-center justify-center rounded-2xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white hover:bg-zinc-900 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-white'
            href={card.amazonItUrl}
            target='_blank'
            rel='noreferrer'
          >
            Search on Amazon.it
          </a>

          {props.onAlreadyOwns && (
            <button
              type='button'
              className='w-full cursor-pointer rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-900 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900'
              onClick={() => props.onAlreadyOwns?.(card.id)}
              disabled={props.alreadyOwnsDisabled}
            >
              {props.alreadyOwnsLabel ?? 'Already owns this'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Home() {
  const donationUrl = process.env.NEXT_PUBLIC_DONATION_URL;

  const conversationRef = useRef<HTMLDivElement | null>(null);
  const conversationEndRef = useRef<HTMLDivElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);
  const forceScrollRef = useRef(false);

  const [messages, setMessages] = useState<UiMessage[]>([
    {
      role: 'assistant',
      text: 'Describe your friend and the occasion. Helpful extras: themes they love/hate (e.g. cats, space, horror), any games they already own, language constraints (e.g. “must be playable in Italian”), and anything to avoid (e.g. negotiation, hidden roles). I’ll ask a few quick questions (max 6) and then suggest 3 gift-safe board games.',
    },
  ]);
  const [state, setState] = useState<ChatState | null>(null);
  const [chips, setChips] = useState<Array<{ label: string; value: string }>>(
    [],
  );
  const [vibeDraft, setVibeDraft] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState<
    null | 'thinking' | 'bgg_hydrating'
  >(null);
  const [nextTurnWillHydrateBgg, setNextTurnWillHydrateBgg] = useState(false);
  const [recommendations, setRecommendations] = useState<
    RecommendationCard[] | null
  >(null);
  const [excludedOwnedIds, setExcludedOwnedIds] = useState<number[]>([]);
  const [rerollingId, setRerollingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [feedbackHelpful, setFeedbackHelpful] = useState<boolean | null>(null);
  const [feedbackReasons, setFeedbackReasons] = useState<string[]>([]);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackSending, setFeedbackSending] = useState(false);

  const canSend = input.trim().length > 0 && !loading;

  async function send(text: string) {
    const message = text.trim();
    if (!message) return;

    forceScrollRef.current = true;

    setError(null);
    setLoading(true);
    setLoadingPhase(nextTurnWillHydrateBgg ? 'bgg_hydrating' : 'thinking');
    setChips([]);
    setVibeDraft([]);
    setRecommendations(null);
    setExcludedOwnedIds([]);
    setFeedbackHelpful(null);
    setFeedbackReasons([]);
    setFeedbackSent(false);
    setMessages((prev) => [...prev, { role: 'user', text: message }]);

    try {
      const resp = await postChat(state, message);
      setState(resp.state);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: resp.assistantMessage },
      ]);

      if (resp.kind === 'question') {
        setChips(resp.chips);
        setNextTurnWillHydrateBgg(Boolean(resp.meta?.nextTurnWillHydrateBgg));

        if (resp.state.pendingSlot === 'vibes') {
          setVibeDraft([]);
        }
      } else {
        setRecommendations(resp.recommendations);
        setNextTurnWillHydrateBgg(false);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setLoading(false);
      setLoadingPhase(null);
    }
  }

  async function markAlreadyOwned(id: number) {
    if (!state || !recommendations) return;
    if (rerollingId != null) return;

    setRerollingId(id);
    try {
      const currentIds = recommendations.map((r) => r.id);
      const replacement = await postReroll({
        slots: state.slots,
        replaceId: id,
        currentIds,
        excludedIds: excludedOwnedIds,
      });

      setRecommendations((prev) => {
        if (!prev) return prev;
        return prev.map((r) => (r.id === id ? replacement : r));
      });
      setExcludedOwnedIds((prev) => Array.from(new Set([...prev, id])));

      // Recommendation list changed; reset feedback.
      setFeedbackHelpful(null);
      setFeedbackReasons([]);
      setFeedbackSent(false);
    } catch (e) {
      console.warn(e);
    } finally {
      setRerollingId(null);
    }
  }

  const hasResults = recommendations != null;
  const isVibeStep = state?.pendingSlot === 'vibes' && !hasResults;

  useEffect(() => {
    const shouldScroll = forceScrollRef.current || isNearBottomRef.current;
    if (!shouldScroll) return;

    forceScrollRef.current = false;
    requestAnimationFrame(() => {
      conversationEndRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'end',
      });
    });
  }, [messages, chips, loading, error]);

  useEffect(() => {
    if (!recommendations) return;
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  }, [recommendations]);

  const feedbackReasonOptions: Array<{ label: string; value: string }> = [
    { label: 'Too complex', value: 'too_complex' },
    { label: 'Wrong vibe', value: 'wrong_vibe' },
    { label: 'Too long', value: 'too_long' },
    { label: 'Wrong player count', value: 'wrong_player_count' },
    { label: 'Hard to find / expensive', value: 'hard_to_find_or_expensive' },
    { label: 'Already owns / too common', value: 'already_owns_or_too_common' },
  ];

  async function submitFeedback(helpful: boolean, reasons: string[]) {
    if (!state || !recommendations) return;
    if (feedbackSending || feedbackSent) return;

    setFeedbackSending(true);
    try {
      const event: FeedbackEvent = {
        sessionId: getSessionId(),
        helpful,
        reasons: reasons
          .filter((r) => FeedbackReasonSchema.safeParse(r).success)
          .map((r) => r as FeedbackEvent['reasons'][number]),
        slots: state.slots,
        recommendedIds: recommendations.map((r) => r.id) as [
          number,
          number,
          number,
        ],
        createdAt: new Date().toISOString(),
        userAgent:
          typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      };

      await postFeedback(event);
      setFeedbackSent(true);
    } catch (e) {
      // Don’t block the main flow if feedback fails.
      console.warn(e);
    } finally {
      setFeedbackSending(false);
    }
  }

  return (
    <div className='relative min-h-dvh overflow-hidden bg-zinc-50 text-zinc-950 dark:bg-black dark:text-zinc-50'>
      <div className='pointer-events-none absolute inset-0'>
        <div className='absolute -left-24 -top-24 h-72 w-72 rounded-full bg-amber-200/40 blur-3xl dark:bg-amber-500/10' />
        <div className='absolute -right-24 top-24 h-72 w-72 rounded-full bg-zinc-200/60 blur-3xl dark:bg-zinc-800/20' />
        <div className='absolute bottom-[-10rem] left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-amber-100/60 blur-3xl dark:bg-amber-500/10' />
      </div>

      <main className='relative mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 pb-12 pt-10'>
        <header className='space-y-4'>
          <div className='flex items-start justify-between gap-4'>
            <div className='space-y-2'>
              <div className='inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200'>
                <span className='h-1.5 w-1.5 rounded-full bg-amber-500/80' />
                Gift Receipt Mode
              </div>
              <h1 className='text-3xl font-semibold leading-tight tracking-tight'>
                Boardgame Gift Finder
              </h1>
              <p className='max-w-xl text-sm leading-relaxed text-zinc-700 dark:text-zinc-300'>
                Describe your friend. I’ll ask a few quick questions (max 5) and
                print a neat 3-pick “gift receipt”.
              </p>
            </div>

            <div className='shrink-0 rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-center dark:border-zinc-800 dark:bg-zinc-950'>
              <div className='font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400'>
                Build
              </div>
              <div className='mt-1 text-sm font-semibold'>MVP</div>
            </div>
          </div>

          <div className='rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'>
            Don’t include sensitive personal information.
          </div>
        </header>

        <section className='relative overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950'>
          <div className='flex items-center justify-between gap-3 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800'>
            <div>
              <p className='font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400'>
                Conversation
              </p>
              <p className='mt-1 text-sm text-zinc-700 dark:text-zinc-300'>
                Answer with text or tap a chip.
              </p>
            </div>
            <div className='rounded-full border border-zinc-200 bg-white px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200'>
              6 Q max
            </div>
          </div>

          <div
            ref={conversationRef}
            className='max-h-[55dvh] space-y-3 overflow-y-auto px-5 py-5'
            onScroll={() => {
              const el = conversationRef.current;
              if (!el) return;
              const remaining =
                el.scrollHeight - el.scrollTop - el.clientHeight;
              isNearBottomRef.current = remaining < 120;
            }}
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={
                  m.role === 'assistant'
                    ? 'mr-10 rounded-3xl border border-zinc-200 bg-zinc-50 px-5 py-4 text-sm leading-relaxed text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900/30 dark:text-zinc-50'
                    : 'ml-10 rounded-3xl bg-zinc-950 px-5 py-4 text-sm leading-relaxed text-white dark:bg-zinc-50 dark:text-zinc-950'
                }
              >
                {m.text}
              </div>
            ))}

            {loading && (
              <div className='mr-10 flex items-center gap-3 rounded-3xl border border-zinc-200 bg-zinc-50 px-5 py-4 text-sm leading-relaxed text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900/30 dark:text-zinc-50'>
                <span
                  className='h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-amber-500 dark:border-zinc-700 dark:border-t-amber-300'
                  aria-hidden='true'
                />
                <div className='min-w-0'>
                  <div className='font-medium'>
                    {loadingPhase === 'bgg_hydrating'
                      ? 'Hydrating BGG details…'
                      : 'Thinking…'}
                  </div>
                  {loadingPhase === 'bgg_hydrating' && (
                    <div className='mt-0.5 text-xs text-zinc-600 dark:text-zinc-300'>
                      This can take a few seconds.
                    </div>
                  )}
                </div>
              </div>
            )}

            {chips.length > 0 && !hasResults && !isVibeStep && (
              <div className='flex flex-wrap gap-2 pt-1'>
                {chips.map((c) => (
                  <button
                    key={c.value}
                    type='button'
                    className='cursor-pointer rounded-full border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900'
                    onClick={() => send(c.value)}
                    disabled={loading}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}

            {chips.length > 0 && !hasResults && isVibeStep && (
              <div className='flex flex-wrap gap-2 pt-1'>
                {chips
                  .filter((c) => c.value !== 'continue')
                  .map((c) => {
                    const active = vibeDraft.includes(c.value);
                    return (
                      <button
                        key={c.value}
                        type='button'
                        className={
                          active
                            ? 'cursor-pointer rounded-full border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100 dark:hover:bg-amber-500/15'
                            : 'cursor-pointer rounded-full border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900'
                        }
                        disabled={loading}
                        onClick={() => {
                          setVibeDraft((prev) => {
                            if (prev.includes(c.value))
                              return prev.filter((v) => v !== c.value);
                            if (prev.length >= 2) return prev;
                            return [...prev, c.value];
                          });
                        }}
                      >
                        {c.label}
                      </button>
                    );
                  })}

                <button
                  type='button'
                  className='cursor-pointer rounded-full bg-zinc-950 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-white'
                  disabled={loading}
                  onClick={() => {
                    if (vibeDraft.length === 0) {
                      void send('continue');
                      return;
                    }
                    void send(`vibes:${vibeDraft.join(',')}`);
                  }}
                >
                  Continue
                </button>
              </div>
            )}

            {error && (
              <p className='rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200'>
                {error}
              </p>
            )}

            <div ref={conversationEndRef} />
          </div>

          <div className='sticky bottom-0 border-t border-zinc-200 bg-white px-5 py-5 dark:border-zinc-800 dark:bg-zinc-950'>
            <div className='flex gap-2'>
              <input
                className='flex-1 rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-amber-200 dark:border-zinc-800 dark:bg-zinc-950 dark:focus:ring-amber-500/20'
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={loading ? 'Thinking…' : 'Type your answer…'}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canSend) {
                    setInput('');
                    void send(input);
                  }
                }}
                disabled={loading}
              />
              <button
                type='button'
                className='cursor-pointer rounded-2xl bg-zinc-950 px-5 py-3 text-sm font-semibold text-white hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-white'
                disabled={!canSend}
                onClick={() => {
                  const current = input;
                  setInput('');
                  void send(current);
                }}
              >
                Send
              </button>
            </div>
          </div>
        </section>

        {recommendations && (
          <section ref={resultsRef} className='space-y-3'>
            <div className='rounded-3xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950'>
              <div className='flex flex-wrap items-baseline justify-between gap-3'>
                <div>
                  <p className='font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400'>
                    Printed receipt
                  </p>
                  <h2 className='mt-2 text-lg font-semibold tracking-tight'>
                    Your 3 picks
                  </h2>
                </div>
                <p className='text-sm text-zinc-600 dark:text-zinc-300'>
                  Prices vary by edition/seller. Amazon results may differ.
                </p>
              </div>
            </div>

            <div className='grid gap-4'>
              {recommendations.map((r) => (
                <RecommendationCardView
                  key={r.id}
                  card={r}
                  onAlreadyOwns={markAlreadyOwned}
                  alreadyOwnsDisabled={rerollingId != null}
                  alreadyOwnsLabel={
                    rerollingId === r.id
                      ? 'Finding an alternative…'
                      : 'Already owns this'
                  }
                />
              ))}
            </div>

            <div className='rounded-3xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950'>
              <div className='flex flex-wrap items-center justify-between gap-3'>
                <div>
                  <p className='font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400'>
                    Feedback
                  </p>
                  <p className='mt-2 text-sm text-zinc-700 dark:text-zinc-300'>
                    Was this helpful?
                  </p>
                </div>

                <div className='flex gap-2'>
                  <button
                    type='button'
                    className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed ${
                      feedbackHelpful === true
                        ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100'
                        : 'border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900'
                    }`}
                    disabled={feedbackSending || feedbackSent}
                    onClick={() => {
                      setFeedbackHelpful(true);
                      void submitFeedback(true, []);
                    }}
                  >
                    Yes
                  </button>
                  <button
                    type='button'
                    className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed ${
                      feedbackHelpful === false
                        ? 'border-zinc-300 bg-zinc-100 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50'
                        : 'border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900'
                    }`}
                    disabled={feedbackSending || feedbackSent}
                    onClick={() => {
                      setFeedbackHelpful(false);
                    }}
                  >
                    No
                  </button>
                </div>
              </div>

              {feedbackHelpful === false && !feedbackSent && (
                <div className='mt-4'>
                  <p className='font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400'>
                    What went wrong?
                  </p>
                  <div className='mt-3 flex flex-wrap gap-2'>
                    {feedbackReasonOptions.map((opt) => {
                      const active = feedbackReasons.includes(opt.value);
                      return (
                        <button
                          key={opt.value}
                          type='button'
                          className={`cursor-pointer rounded-full border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed ${
                            active
                              ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100'
                              : 'border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900'
                          }`}
                          disabled={feedbackSending}
                          onClick={() => {
                            setFeedbackReasons((prev) =>
                              prev.includes(opt.value)
                                ? prev.filter((v) => v !== opt.value)
                                : [...prev, opt.value],
                            );
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                    <button
                      type='button'
                      className='cursor-pointer rounded-full bg-zinc-950 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-white'
                      disabled={feedbackSending || feedbackReasons.length === 0}
                      onClick={() => {
                        void submitFeedback(false, feedbackReasons);
                      }}
                    >
                      Submit
                    </button>
                  </div>
                </div>
              )}

              {feedbackSent && (
                <p className='mt-4 text-sm text-zinc-600 dark:text-zinc-300'>
                  Thanks — noted.
                </p>
              )}
            </div>
          </section>
        )}

        <footer className='flex flex-col gap-2 border-t border-zinc-200 pt-8 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-300'>
          <a
            href='https://boardgamegeek.com'
            target='_blank'
            rel='noreferrer'
            className='cursor-pointer underline underline-offset-4'
          >
            Powered by BGG
          </a>
          {donationUrl ? (
            <a
              href={donationUrl}
              target='_blank'
              rel='noreferrer'
              className='cursor-pointer underline underline-offset-4'
            >
              Support this project
            </a>
          ) : null}
          <div className='font-mono text-[11px] uppercase tracking-widest'>
            Donations don’t affect recommendations.
          </div>
        </footer>
      </main>
    </div>
  );
}
