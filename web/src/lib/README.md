This folder contains the core (mostly server-side) modules for the MVP:

- CSV candidate generation from the repo root `BGGDatabase.csv`
- BGG XML API client (server-side only) with batching + TTL caching
- Deterministic scoring + relaxation to always return 3 picks
- LLM adapters for slot extraction and explanation (optional)
