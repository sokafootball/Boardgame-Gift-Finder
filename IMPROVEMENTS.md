# Improvements / Backlog

## Monetization (Amazon)

- **Budget handling (MVP → v2):** Treat budget as a _soft_ preference in MVP and link out to Amazon via affiliate-tagged **search links** (no guaranteed price).
- **Marketplace (MVP):** Link only to **Amazon.it** with no in-app marketplace switching.
- **Marketplace (later):** Add multi-country marketplaces (auto-detect + user override) and separate affiliate tags per marketplace/program.
- **Later:** Add robust product matching (ASIN), and optionally show price/availability **only** via Amazon’s official/approved mechanisms and within their display/caching rules.
- Add A/B testing for link wording (e.g. “Buy on Amazon” vs “Check price on Amazon”) while keeping disclosures compliant.

## Monetization (Donations)

- Add an optional “Support this project” donation link in the **footer** (no feature unlocks).
- Double-check licensing classification: BGG’s policy states voluntary donations still require a commercial license (often free), so treat this as a licensing milestone.

## Data (BGG)

- Expand hydration fields (players, play time, age, weight, categories/mechanics) for better filtering/scoring.
- Improve caching strategy to reduce BGG requests and avoid rate limits.
  - Note: current caching is in-memory per Node process; it is lost on restarts/deploys and is not shared across instances.
  - Add eviction/size bounds (stale entries currently remain in memory).
  - Consider a persistent/shared cache (e.g. Redis/SQLite/Postgres) if running multiple instances or if warm-cache across restarts is important.
- Add game images/thumbnails only after confirming BGG/asset usage rights and choosing a safe proxy/caching/resizing approach.

## Recommendations (Quality)

- **MVP rule:** Exclude expansions / “requires base game” items from recommendations by default.
- **MVP rule:** Apply a default complexity (BGG weight) ceiling, with **parametric** thresholds (config-driven) and an explicit user opt-in for heavier games.
- Default mapping (initial): “simple rules” → weight ≤ 2.2, “medium OK” → weight ≤ 2.8; allow explicit “heavier games” request to exceed the ceiling.
- Improve “vibe → mechanics/categories” mapping based on user feedback.
- Add a fallback set for common gift scenarios (couples, family, party) if constraints are sparse.
