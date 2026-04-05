# Vistara

A personal movie and TV show watchlist. Add anything, track episode progress season by season, see aggregated critic scores, and let an AI pick something to watch based on your mood.

## Features

- **Watchlist** — grid view with filter by status, media type, and mood tag; sort by date or title
- **Search** — debounced TMDB search; add with status and mood tags in one step
- **Detail page** — backdrop hero, IMDB / Rotten Tomatoes / Metacritic scores, genre tags
- **Episode tracker** — check off individual episodes or mark an entire season at once; progress bar updates live
- **Mood Pick** — describe or pick a mood; Claude recommends from your unwatched list
- **Google Collections import** — upload a Google Takeout JSON, preview TMDB matches, confirm bulk import

## Prerequisites

| Service | What you need |
|---|---|
| [Supabase](https://supabase.com) | Project URL + anon key |
| [TMDB](https://www.themoviedb.org/settings/api) | API bearer token (free) |
| [OMDB](https://www.omdbapi.com/apikey.aspx) | API key (free tier) |
| [Anthropic](https://console.anthropic.com) | API key (for Mood Pick) |

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.local.example .env.local
# Fill in the four keys (see Prerequisites)

# 3. Create the database tables
# Paste supabase/migrations/001_init.sql into your Supabase SQL editor and run it

# 4. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm start` | Serve production build |
| `npm run lint` | Run ESLint |

## Project layout

```
src/
  app/              # Next.js App Router pages and API routes
  components/       # Shared React components
  lib/              # Supabase client, TMDB/OMDB helpers, shared types
supabase/
  migrations/       # SQL schema files
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for a full breakdown and [DESIGN.md](./DESIGN.md) for UI decisions.
