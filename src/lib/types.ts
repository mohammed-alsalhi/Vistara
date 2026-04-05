export type MediaType = 'movie' | 'tv'
export type WatchStatus = 'plan_to_watch' | 'watching' | 'watched' | 'dropped'

export const MOODS = [
  'Feel-good',
  'Thrilling',
  'Romantic',
  'Dark',
  'Funny',
  'Thought-provoking',
  'Action-packed',
  'Relaxing',
  'Scary',
  'Inspiring',
] as const
export type Mood = (typeof MOODS)[number]

export interface WatchlistItem {
  id: string
  tmdb_id: number
  media_type: MediaType
  title: string
  poster_path: string | null
  status: WatchStatus
  moods: Mood[]
  added_at: string
  watched_at: string | null
}

export interface EpisodeProgress {
  id: string
  watchlist_item_id: string
  season_number: number
  episode_number: number
  watched_at: string
}

// TMDB types
export interface TmdbMovie {
  id: number
  title: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  release_date: string
  vote_average: number
  vote_count: number
  genres: { id: number; name: string }[]
  runtime: number | null
}

export interface TmdbShow {
  id: number
  name: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  first_air_date: string
  vote_average: number
  vote_count: number
  genres: { id: number; name: string }[]
  number_of_seasons: number
  number_of_episodes: number
  seasons: TmdbSeason[]
  status: string
}

export interface TmdbSeason {
  id: number
  season_number: number
  name: string
  episode_count: number
  poster_path: string | null
  air_date: string | null
  episodes?: TmdbEpisode[]
}

export interface TmdbEpisode {
  id: number
  episode_number: number
  season_number: number
  name: string
  overview: string
  still_path: string | null
  air_date: string | null
  runtime: number | null
}

export interface TmdbSearchResult {
  id: number
  media_type: MediaType
  title: string
  poster_path: string | null
  release_date?: string
  first_air_date?: string
  vote_average: number
  overview: string
}

// OMDB / aggregated ratings
export interface AggregatedRatings {
  imdb?: string       // e.g. "8.2/10"
  rotten_tomatoes?: string  // e.g. "94%"
  metacritic?: string // e.g. "88/100"
}

// Full detail returned from our API
export interface ItemDetail {
  watchlist_item: WatchlistItem | null
  tmdb: TmdbMovie | TmdbShow
  media_type: MediaType
  ratings: AggregatedRatings
  episodes_watched?: EpisodeProgress[]
}
