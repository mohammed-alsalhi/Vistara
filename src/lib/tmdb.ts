import type { TmdbMovie, TmdbShow, TmdbSeason, TmdbSearchResult, AggregatedRatings } from './types'

const TMDB_BASE = 'https://api.themoviedb.org/3'
const OMDB_BASE = 'https://www.omdbapi.com'

function tmdbHeaders() {
  return {
    Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
    accept: 'application/json',
  }
}

export const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p'

export function posterUrl(path: string | null, size: 'w342' | 'w500' | 'original' = 'w342') {
  if (!path) return null
  return `${TMDB_IMAGE_BASE}/${size}${path}`
}

export async function searchTmdb(query: string): Promise<TmdbSearchResult[]> {
  const res = await fetch(
    `${TMDB_BASE}/search/multi?query=${encodeURIComponent(query)}&include_adult=false&language=en-US&page=1`,
    { headers: tmdbHeaders(), next: { revalidate: 60 } }
  )
  if (!res.ok) throw new Error('TMDB search failed')
  const data = await res.json()
  return (data.results as any[])
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .map((r) => ({
      id: r.id,
      media_type: r.media_type,
      title: r.title ?? r.name,
      poster_path: r.poster_path ?? null,
      release_date: r.release_date,
      first_air_date: r.first_air_date,
      vote_average: r.vote_average ?? 0,
      overview: r.overview ?? '',
    }))
}

export async function fetchMovie(tmdbId: number): Promise<TmdbMovie> {
  const res = await fetch(
    `${TMDB_BASE}/movie/${tmdbId}?language=en-US`,
    { headers: tmdbHeaders(), next: { revalidate: 3600 } }
  )
  if (!res.ok) throw new Error('TMDB movie fetch failed')
  return res.json()
}

export async function fetchShow(tmdbId: number): Promise<TmdbShow> {
  const res = await fetch(
    `${TMDB_BASE}/tv/${tmdbId}?language=en-US`,
    { headers: tmdbHeaders(), next: { revalidate: 3600 } }
  )
  if (!res.ok) throw new Error('TMDB show fetch failed')
  return res.json()
}

export async function fetchSeason(tmdbId: number, seasonNumber: number): Promise<TmdbSeason> {
  const res = await fetch(
    `${TMDB_BASE}/tv/${tmdbId}/season/${seasonNumber}?language=en-US`,
    { headers: tmdbHeaders(), next: { revalidate: 3600 } }
  )
  if (!res.ok) throw new Error('TMDB season fetch failed')
  return res.json()
}

export async function fetchAggregatedRatings(
  title: string,
  year: string | undefined,
  imdbId?: string
): Promise<AggregatedRatings> {
  const omdbKey = process.env.OMDB_API_KEY
  if (!omdbKey) return {}

  const params = new URLSearchParams({ apikey: omdbKey, t: title })
  if (year) params.set('y', year.slice(0, 4))
  if (imdbId) {
    params.delete('t')
    if (year) params.delete('y')
    params.set('i', imdbId)
  }

  const res = await fetch(`${OMDB_BASE}/?${params}`, { next: { revalidate: 86400 } })
  if (!res.ok) return {}
  const data = await res.json()
  if (data.Response === 'False') return {}

  const ratings: AggregatedRatings = {}
  if (data.imdbRating && data.imdbRating !== 'N/A') ratings.imdb = `${data.imdbRating}/10`
  if (data.Metascore && data.Metascore !== 'N/A') ratings.metacritic = `${data.Metascore}/100`
  for (const r of data.Ratings ?? []) {
    if (r.Source === 'Rotten Tomatoes') ratings.rotten_tomatoes = r.Value
  }
  return ratings
}

// Fetch TMDB external IDs (to get imdb_id for OMDB lookup)
export async function fetchExternalIds(tmdbId: number, mediaType: 'movie' | 'tv'): Promise<{ imdb_id?: string }> {
  const res = await fetch(
    `${TMDB_BASE}/${mediaType}/${tmdbId}/external_ids`,
    { headers: tmdbHeaders(), next: { revalidate: 86400 } }
  )
  if (!res.ok) return {}
  return res.json()
}
