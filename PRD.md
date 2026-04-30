## Problem Statement

Buying a board game as a gift is hard for non-gamers and casual buyers because they don’t know the right questions to ask, they can’t confidently translate preferences into a good game choice, and they fear buying something too complex, too long, or unsuitable for the recipient.

## Solution

A mobile-first web app that uses generative AI to ask a short, adaptive sequence of questions (max 5), then recommends the best 3 “gift-safe” board games with clear tradeoffs. Recommendations are grounded in factual game metadata sourced from BoardGameGeek (BGG) and a local CSV dataset; the AI is used to guide questioning and to explain recommendations, not to invent facts. Each recommendation includes an outbound link to search for the game on Amazon.it. The MVP does not use affiliate links, does not show prices, and does not display images.

## User Stories

1. As a gift buyer, I want to describe my friend in one text box, so that I don’t have to know what questions to answer.
2. As a gift buyer, I want the app to ask only the missing questions, so that I can finish quickly.
3. As a gift buyer, I want the flow to take under 90 seconds on mobile, so that I can use it while shopping.
4. As a gift buyer, I want the app to ask at most 5 questions, so that I don’t get stuck in a long chat.
5. As a gift buyer, I want to answer using quick-pick chips, so that I can avoid typing.
6. As a gift buyer, I want to specify budget ranges, so that the recommendations feel realistic even if prices vary.
7. As a gift buyer, I want to specify player count, so that I don’t buy something that won’t work for the group.
8. As a gift buyer, I want to specify the recipient’s age/reading level, so that I don’t buy something too advanced.
9. As a gift buyer, I want to express the vibe (e.g., party, strategy, cooperative), so that the suggestion matches the occasion.
10. As a gift buyer, I want to express complexity tolerance (“simple rules” vs “medium ok”), so that I don’t buy something intimidating.
11. As a gift buyer, I want the app to detect answers I already provided in my free text, so that it doesn’t ask duplicates.
12. As a gift buyer, I want the app to confirm ambiguous inferences (“sounds like 3–4 players—correct?”), so that it doesn’t assume wrongly.
13. As a gift buyer, I want exactly 3 recommendations every time, so that I always have options.
14. As a gift buyer, I want each recommendation to include a short explanation, so that I can trust the pick.
15. As a gift buyer, I want each recommendation to include tradeoffs, so that I can choose confidently.
16. As a gift buyer, I want each recommendation to show factual fields (players/time/age/complexity), so that I can sanity-check quickly.
17. As a gift buyer, I want the app to avoid recommending expansions by default, so that I don’t buy something unusable.
18. As a gift buyer, I want the app to avoid overly complex hobby games unless I opt in, so that gifts are “gift-safe.”
19. As a gift buyer, I want to explicitly ask for heavier games, so that I can get deeper recommendations if needed.
20. As a gift buyer, I want to click a “Search on Amazon.it” button, so that I can buy the game easily.
21. As a gift buyer, I want the app to be clear that Amazon search results may vary by edition/seller, so that I’m not surprised.
22. As a gift buyer, I want the app to work without creating an account, so that I can use it instantly.
23. As a privacy-conscious user, I want my chat text not to be stored by default, so that I can share personal details safely.
24. As a privacy-conscious user, I want the app to warn me not to include sensitive personal data, so that I can avoid oversharing.
25. As a user, I want the app to remain usable even if BGG is throttling, so that I can still get recommendations.
26. As a user, I want results to load quickly, so that I don’t abandon the flow.
27. As a user, I want clear attribution to BGG (“Powered by BGG”), so that I understand the data source.
28. As a user, I want recommendations to be based on real data (no hallucinated facts), so that I can rely on the details.
29. As a user, I want the app to clearly indicate when a detail is unknown, so that I don’t make decisions on invented data.
30. As a supporter, I want to donate from a simple footer link, so that I can support the project without being pressured.
31. As a supporter, I want to know donations don’t affect recommendations, so that I can trust the neutrality.
32. As the product owner, I want the app to minimize BGG API calls via caching, so that we comply with usage expectations and avoid suspension.
33. As the product owner, I want configuration-driven thresholds (e.g., complexity ceilings), so that we can tune quality without redeploying frequently.
34. As the product owner, I want deterministic retrieval and scoring before the LLM writes copy, so that we control quality and reduce hallucinations.
35. As the product owner, I want to keep the MVP free of images, so that we avoid licensing/performance risk.
36. As the product owner, I want to ship a non-affiliate MVP first, so that we validate demand before monetization.
37. As the product owner, I want to later add affiliate links as a clear versioned milestone, so that licensing and disclosures are handled cleanly.
38. As the product owner, I want to later add multi-marketplace support, so that we can expand beyond Amazon.it.

## Implementation Decisions

- Label: `needs-triage`

Product behavior

- Target user: non-gamer/casual buyer purchasing a gift quickly on mobile.
- Outcome: return “Top 3 with tradeoffs.”
- Conversation UX: adaptive chat with quick-pick chips; hard cap of 5 questions.
- Minimum slots to fill: budget, player count, age/reading, vibe (up to 2), complexity tolerance.
- Always return 3: if constraints conflict, relax in a deterministic order (relax vibe first, keep player count last).

Data + grounding

- Factual fields are sourced from BGG (and local CSV); the LLM must not invent factual values.
- If a factual field is missing, show “Unknown.”
- Retrieval strategy (hybrid): use local CSV for candidate generation; hydrate missing fields from BGG for a limited set of candidates before final selection.

BGG integration constraints

- BGG calls are server-side only.
- Use BGG authorization token via the Authorization Bearer header.
- Minimize calls with caching and request caps.
- Hydration caps per session: candidate pool up to ~2,000 base games; hydrate up to 60 games; fetch in batches of up to 20 game ids; max 3 BGG requests per session.

Caching policy

- Cache game details by id for 30 days.
- Cache search results for 24 hours.
- Serve stale cache when BGG is throttling/unavailable.

Recommendation quality guardrails

- Exclude expansions by default.
- Default complexity ceiling is enabled.
- Complexity thresholds are parametric/config-driven; initial mapping: “simple rules” ≤ 2.2 weight, “medium ok” ≤ 2.8 weight.
- Allow explicit user opt-in to heavier games.

Amazon linking

- MVP links are non-affiliate.
- MVP marketplace is Amazon.it only; no user switching.
- Link style: “Search on Amazon.it” using a search query derived from the official game name + “board game”.
- Budget is treated as a soft preference; the UI should not promise price.

Disclosures

- Show “Powered by BGG” in the UI.
- Donations: footer-only donation link; donations do not unlock features.
- Note: BGG policy considers voluntary donations as commercial for licensing classification (likely free), so launch planning should reflect that.

LLM responsibilities and contract

- The LLM acts as a slot-filler and copywriter.
- The LLM outputs structured data (JSON) for: extracted slots, missing slots, next question, and chip options.
- The deterministic retrieval/scoring produces candidate data; the LLM writes explanations only from provided candidate facts.

Major modules (proposed)

- Conversation Orchestrator: manages slot state, turn-taking, max question cap, and question/chip generation.
- LLM Adapter: validates/normalizes structured JSON outputs and enforces the “no hallucinated facts” contract.
- Candidate Generator: uses the CSV to propose a bounded candidate set.
- BGG Client: fetches details in batches with authorization, rate limiting, and error handling.
- Cache Layer: stores search and details with TTLs; serves stale on upstream failure.
- Scoring + Relaxation Engine (deep module): applies filters, scoring, and relaxation ordering to always return 3.
- Amazon Link Builder: generates Amazon.it search links from official names.
- Results Composer: builds the final three-card view model and the LLM prompt context.
- Observability: minimal operational logging without storing full chats by default.

## Testing Decisions

Principles

- Test external behavior and invariants (inputs → outputs), not implementation details.
- Prefer deep-module tests for retrieval/scoring/relaxation and LLM JSON validation.
- Use deterministic fixtures for CSV subsets and mocked BGG responses.

Modules to test

- Scoring + Relaxation Engine: always returns 3, respects hard constraints (player count), applies relaxation order.
- Expansion filter: never returns expansions in MVP.
- Complexity ceiling: enforces default thresholds; respects “heavier games” opt-in.
- LLM Adapter: rejects malformed JSON, missing required keys, or attempts to include invented factual fields.
- Amazon Link Builder: generates correct Amazon.it search URLs and escapes queries.
- Cache Layer: TTL behavior, stale-on-error behavior, and keying by game id / query.
- BGG Client: batching behavior (≤20 ids), request cap enforcement, and graceful handling of throttling responses.

## Out of Scope

- Images/thumbnails.
- Affiliate links, affiliate disclosures, and revenue optimization.
- Amazon product matching (ASIN) and showing price/availability.
- Multi-marketplace support beyond Amazon.it.
- User accounts, saved profiles, and shareable recommendation links.
- Importing BGG collections, forums, comments, or social features.
- Background refresh jobs and advanced analytics.

## Further Notes

- MVP success metric: user obtains 3 gift-safe recommendations in under 90 seconds on mobile, with correct factual fields and working Amazon.it links.
- Compliance: BGG registration and authorization is required for nearly all XML API usage; server-side caching and minimal request volume reduce risk of throttling and license suspension.
- The donation-only model still affects licensing classification under the provided BGG policy; treat it as a licensing milestone even if it is likely free.
