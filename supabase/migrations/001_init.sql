-- Watchlist items (movies and TV shows)
create table if not exists watchlist_items (
  id uuid primary key default gen_random_uuid(),
  tmdb_id integer not null,
  media_type text not null check (media_type in ('movie', 'tv')),
  title text not null,
  poster_path text,
  status text not null default 'plan_to_watch'
    check (status in ('plan_to_watch', 'watching', 'watched', 'dropped')),
  moods text[] default '{}',
  added_at timestamptz not null default now(),
  watched_at timestamptz,
  unique (tmdb_id, media_type)
);

-- Episode-level progress for TV shows
create table if not exists episode_progress (
  id uuid primary key default gen_random_uuid(),
  watchlist_item_id uuid not null references watchlist_items(id) on delete cascade,
  season_number integer not null,
  episode_number integer not null,
  watched_at timestamptz not null default now(),
  unique (watchlist_item_id, season_number, episode_number)
);

create index if not exists idx_episode_progress_item on episode_progress(watchlist_item_id);
create index if not exists idx_watchlist_status on watchlist_items(status);
create index if not exists idx_watchlist_media_type on watchlist_items(media_type);
