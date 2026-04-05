import { NextRequest, NextResponse } from 'next/server'
import {
  fetchMovie,
  fetchShow,
  fetchSeason,
  fetchAggregatedRatings,
  fetchExternalIds,
} from '@/lib/tmdb'
import type { MediaType } from '@/lib/types'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const mediaType = req.nextUrl.searchParams.get('type') as MediaType
  const withSeasons = req.nextUrl.searchParams.get('seasons') === '1'

  if (!mediaType || !['movie', 'tv'].includes(mediaType)) {
    return NextResponse.json({ error: 'type param required (movie|tv)' }, { status: 400 })
  }

  const tmdbId = parseInt(id, 10)
  if (isNaN(tmdbId)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 })

  try {
    const [tmdb, externalIds] = await Promise.all([
      mediaType === 'movie' ? fetchMovie(tmdbId) : fetchShow(tmdbId),
      fetchExternalIds(tmdbId, mediaType),
    ])

    const title = 'title' in tmdb ? tmdb.title : tmdb.name
    const year = 'release_date' in tmdb ? tmdb.release_date : (tmdb as any).first_air_date

    const ratings = await fetchAggregatedRatings(title, year, externalIds.imdb_id)

    let seasons = undefined
    if (withSeasons && mediaType === 'tv') {
      const show = tmdb as any
      seasons = await Promise.all(
        (show.seasons as any[])
          .filter((s: any) => s.season_number > 0)
          .map((s: any) => fetchSeason(tmdbId, s.season_number))
      )
    }

    return NextResponse.json({ tmdb, ratings, seasons })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to fetch details' }, { status: 500 })
  }
}
