# API Reference

All routes are Next.js Route Handlers under `/api`. They return JSON. Errors return `{ error: string }` with an appropriate HTTP status.

---

## Search

### `GET /api/search`

Search TMDB for movies and TV shows.

**Query params**

| Param | Required | Description |
|---|---|---|
| `q` | yes | Search query (min 2 characters) |

**Response** — array of search results

```json
[
  {
    "id": 550,
    "media_type": "movie",
    "title": "Fight Club",
    "poster_path": "/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg",
    "release_date": "1999-10-15",
    "vote_average": 8.433,
    "overview": "A ticking-time-bomb insomniac..."
  }
]
```

---

## TMDB Detail

### `GET /api/tmdb/[id]`

Fetch full metadata for a movie or show, plus aggregated critic ratings.

**Path params**

| Param | Description |
|---|---|
| `id` | TMDB movie/show ID |

**Query params**

| Param | Required | Description |
|---|---|---|
| `type` | yes | `movie` or `tv` |
| `seasons` | no | `1` to include full episode lists for each season |

**Response**

```json
{
  "tmdb": { /* TmdbMovie or TmdbShow */ },
  "ratings": {
    "imdb": "8.8/10",
    "rotten_tomatoes": "89%",
    "metacritic": "65/100"
  },
  "seasons": [ /* TmdbSeason[] with episodes — only when seasons=1 */ ]
}
```

---

## Watchlist

### `GET /api/watchlist`

List all watchlist items.

**Query params** (all optional)

| Param | Values | Description |
|---|---|---|
| `status` | `plan_to_watch` \| `watching` \| `watched` \| `dropped` | Filter by status |
| `type` | `movie` \| `tv` | Filter by media type |
| `mood` | any Mood string | Filter items containing this mood tag |

**Response** — `WatchlistItem[]`

---

### `POST /api/watchlist`

Add an item to the watchlist. Uses upsert — safe to call if the item already exists.

**Body**

```json
{
  "tmdb_id": 550,
  "media_type": "movie",
  "title": "Fight Club",
  "poster_path": "/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg",
  "status": "plan_to_watch",
  "moods": ["Dark", "Thought-provoking"]
}
```

`status` and `moods` are optional (defaults: `plan_to_watch`, `[]`).

**Response** — `WatchlistItem` (201)

---

### `PATCH /api/watchlist/[id]`

Update the status and/or mood tags of a watchlist item.

**Body** (all fields optional)

```json
{
  "status": "watched",
  "moods": ["Feel-good", "Funny"]
}
```

Setting `status: "watched"` automatically sets `watched_at` to now. Any other status clears `watched_at`.

**Response** — updated `WatchlistItem`

---

### `DELETE /api/watchlist/[id]`

Remove an item. All episode progress is cascade-deleted.

**Response** — 204 No Content

---

## Episode Progress

### `GET /api/watchlist/[id]/episodes`

List all watched episodes for a show.

**Response** — `EpisodeProgress[]`

```json
[
  {
    "id": "uuid",
    "watchlist_item_id": "uuid",
    "season_number": 1,
    "episode_number": 3,
    "watched_at": "2026-04-05T10:00:00Z"
  }
]
```

---

### `POST /api/watchlist/[id]/episodes`

Mark one or more episodes as watched. Idempotent.

If the item's current status is `plan_to_watch`, it is automatically promoted to `watching`.

**Body**

```json
{
  "episodes": [
    { "season_number": 1, "episode_number": 1 },
    { "season_number": 1, "episode_number": 2 }
  ]
}
```

**Response** — array of created `EpisodeProgress` rows (201)

---

### `DELETE /api/watchlist/[id]/episodes`

Unmark a single episode.

**Body**

```json
{
  "season_number": 1,
  "episode_number": 2
}
```

**Response** — 204 No Content

---

## Import

### `POST /api/import`

Match a list of titles against TMDB. Returns a preview — nothing is saved yet.

**Body** — either `raw` (Google Takeout JSON string) or `items` array:

```json
{ "raw": "<contents of google takeout json file>" }
```

or

```json
{
  "items": [
    { "title": "Inception" },
    { "title": "Breaking Bad" }
  ]
}
```

Capped at 100 titles per call.

**Response**

```json
{
  "matched": [
    {
      "title": "Inception",
      "match": { /* TmdbSearchResult */ }
    }
  ],
  "unmatched": ["Some Unknown Title"]
}
```

---

### `PUT /api/import`

Persist a confirmed set of matched items as `plan_to_watch` entries. Uses upsert.

**Body**

```json
{
  "items": [
    {
      "tmdb_id": 27205,
      "media_type": "movie",
      "title": "Inception",
      "poster_path": "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg"
    }
  ]
}
```

**Response**

```json
{
  "imported": 1,
  "items": [ /* WatchlistItem[] */ ]
}
```

---

## Mood Recommendations

### `POST /api/mood`

Uses Claude Haiku to recommend unwatched items from the watchlist that match a given mood.

**Body**

```json
{
  "mood": "Dark",
  "count": 5
}
```

`count` is optional (default 5).

**Response**

```json
{
  "mood": "Dark",
  "recommendations": [ /* WatchlistItem[] ordered best-to-worst match */ ]
}
```

If the watchlist is empty or Claude cannot parse a response, `recommendations` is `[]` and an optional `message` string explains why.
