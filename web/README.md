This is the MVP web app (Next.js App Router) for the Boardgame Gift Finder.

## Getting Started

### 1) Configure env vars

Copy `.env.example` to `.env.local` and set:

- `BGG_TOKEN` (required to call BGG XML API)
- `OPENAI_API_KEY` (optional; improves slot extraction + explanations)
- `NEXT_PUBLIC_DONATION_URL` (optional; footer link)

### 2) Ensure the CSV is present

The app reads the candidate CSV from the repo root: `../BGGDatabase.csv` (relative to this `web/` folder).

### 3) Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Open http://localhost:3000

### API routes

- `POST /api/chat` — chat turn: updates state, returns next question + chips or final recommendations
- `POST /api/recommend` — direct recommendation call (mostly useful for debugging)

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Notes

- MVP intentionally has **no images**, **no affiliate links**, and **Amazon.it only**.
- BGG requests are server-side only and batched (max 60 games/session, max 3 requests of 20 ids).
