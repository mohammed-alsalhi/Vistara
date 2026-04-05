# Architecture

## Overview

Vistara is a single-user, client-rendered Next.js application. There is no authentication layer — all Supabase access uses the anon key with no RLS policies. All data lives in a Supabase Postgres database; all metadata is fetched on demand from external APIs at request time.

```
Browser (React)
    │
    ├── /api/* (Next.js Route Handlers — server-side)
    │       ├── Supabase Postgres  (persistent state)
    │       ├── TMDB API           (metadata)
    │       ├── OMDB API           (aggregated ratings)
    │       └── Anthropic API      (mood recommendations)
    │
    └── TMDB CDN  (poster images — direct from browser)
```

## Directory structure

```
src/
  app/
    page.tsx                         # Watchlist home
    search/page.tsx                  # TMDB search
    item/[id]/page.tsx               # Detail + episode tracker
    mood/page.tsx                    # Mood-based recommendations
    import/page.tsx                  # Google Collections import wizard
    layout.tsx                       # Root layout (Nav, TooltipProvider)
    globals.css

    api/
      search/route.ts                # GET  — proxy TMDB multi-search
      tmdb/[id]/route.ts             # GET  — detail + season list + ratings
      watchlist/route.ts             # GET list, POST add
      watchlist/[id]/route.ts        # PATCH status/moods, DELETE
      watchlist/[id]/episodes/route.ts  # GET, POST mark watched, DELETE unmark
      import/route.ts                # POST match titles, PUT persist
      mood/route.ts                  # POST Claude recommendation

  components/
    Nav.tsx                          # Top navigation bar
    WatchlistCard.tsx                # Poster card used in grid and mood results
    StatusBadge.tsx                  # Coloured pill for watch status
    RatingBadges.tsx                 # IMDB / RT / Metacritic inline scores
    ui/                              # shadcn/ui primitives (base-ui backed)

  lib/
    types.ts                         # All shared TypeScript types and constants
    supabase.ts                      # Lazy Supabase client (proxy pattern)
    tmdb.ts                          # TMDB + OMDB fetch helpers
    utils.ts                         # cn() utility

supabase/
  migrations/
    001_init.sql                     # watchlist_items + episode_progress tables
```

## Data model

### `watchlist_items`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `tmdb_id` | integer | TMDB movie/show ID |
| `media_type` | text | `'movie'` or `'tv'` |
| `title` | text | Cached from TMDB at add time |
| `poster_path` | text | TMDB image path (null if none) |
| `status` | text | `plan_to_watch` / `watching` / `watched` / `dropped` |
| `moods` | text[] | User-assigned mood tags |
| `added_at` | timestamptz | |
| `watched_at` | timestamptz | Set when status becomes `watched` |

Unique constraint on `(tmdb_id, media_type)` prevents duplicates.

### `episode_progress`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `watchlist_item_id` | uuid FK | Cascades on delete |
| `season_number` | integer | |
| `episode_number` | integer | |
| `watched_at` | timestamptz | |

Unique constraint on `(watchlist_item_id, season_number, episode_number)`. Upsert is safe to call repeatedly.

## API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/search?q=` | TMDB multi-search, returns movies + shows |
| GET | `/api/tmdb/[id]?type=&seasons=` | Full TMDB detail + OMDB ratings; `seasons=1` fetches episode lists |
| GET | `/api/watchlist` | List items, optional `?status=&type=&mood=` filters |
| POST | `/api/watchlist` | Add or upsert item |
| PATCH | `/api/watchlist/[id]` | Update `status` and/or `moods` |
| DELETE | `/api/watchlist/[id]` | Remove item and cascade episodes |
| GET | `/api/watchlist/[id]/episodes` | List watched episodes for an item |
| POST | `/api/watchlist/[id]/episodes` | Mark one or more episodes watched; auto-promotes status from `plan_to_watch` → `watching` |
| DELETE | `/api/watchlist/[id]/episodes` | Unmark a single episode |
| POST | `/api/import` | Match titles against TMDB, return preview |
| PUT | `/api/import` | Persist confirmed matches as `plan_to_watch` items |
| POST | `/api/mood` | Claude Haiku picks from unwatched items for a given mood |

## External integrations

### TMDB
- Auth: Bearer token (`TMDB_API_KEY` env var)
- Used for: search, movie/show metadata, season/episode lists, poster images
- Images served directly from `image.tmdb.org` CDN — no proxying
- Next.js `fetch` cache: search results 60 s, detail 1 h, external IDs 24 h

### OMDB
- Auth: `apikey` query param (`OMDB_API_KEY` env var)
- Used for: IMDB rating, Rotten Tomatoes %, Metacritic score
- Called once per detail page load; cached 24 h via Next.js fetch
- Gracefully degrades — ratings section hidden if key is absent or lookup fails

### Anthropic (Claude Haiku)
- Auth: `ANTHROPIC_API_KEY` env var (picked up automatically by the SDK)
- Used for: mood-based recommendation in `/api/mood`
- Sends the user's unwatched watchlist titles and moods to Claude Haiku, receives an ordered list of item IDs back as JSON
- Max 512 output tokens; model: `claude-haiku-4-5-20251001`

## Key design decisions

**No auth / single-user** — simplest possible setup. Adding Supabase Auth later only requires wrapping routes with a session check and adding `user_id` columns.

**Lazy Supabase client** — the client is created on first use via a Proxy, not at module evaluation. This lets Next.js build the app without requiring env vars to be set at build time.

**Title + poster cached at add time** — storing `title` and `poster_path` in the DB means the watchlist grid never needs to call TMDB just to render cards; only the detail page fetches full metadata.

**OMDB for critic scores** — TMDB only provides its own community vote average. OMDB aggregates IMDB, Rotten Tomatoes, and Metacritic in a single free API call.

**Episode progress via upsert** — marking episodes is idempotent. Bulk-marking a season calls a single POST with an array; the DB unique constraint handles deduplication.
