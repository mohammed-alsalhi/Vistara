'use client'

import { useEffect, useState, use } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { posterUrl } from '@/lib/tmdb'
import { ArrowLeft, Check, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import StatusBadge from '@/components/StatusBadge'
import RatingBadges from '@/components/RatingBadges'
import type {
  WatchlistItem, WatchStatus, TmdbMovie, TmdbShow,
  TmdbSeason, EpisodeProgress, AggregatedRatings, Mood
} from '@/lib/types'
import { MOODS } from '@/lib/types'

const STATUS_OPTIONS: WatchStatus[] = ['plan_to_watch', 'watching', 'watched', 'dropped']
const STATUS_LABELS: Record<WatchStatus, string> = {
  plan_to_watch: 'Plan to Watch',
  watching: 'Watching',
  watched: 'Watched',
  dropped: 'Dropped',
}

export default function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const searchParams = useSearchParams()
  const mediaType = searchParams.get('type') as 'movie' | 'tv'
  const router = useRouter()

  const [tmdb, setTmdb] = useState<TmdbMovie | TmdbShow | null>(null)
  const [seasons, setSeasons] = useState<TmdbSeason[]>([])
  const [ratings, setRatings] = useState<AggregatedRatings>({})
  const [watchlistItem, setWatchlistItem] = useState<WatchlistItem | null>(null)
  const [episodeProgress, setEpisodeProgress] = useState<EpisodeProgress[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const title = tmdb ? ('title' in tmdb ? tmdb.title : tmdb.name) : ''
  const overview = tmdb?.overview ?? ''
  const poster = tmdb ? posterUrl(tmdb.poster_path, 'w500') : null
  const backdrop = tmdb?.backdrop_path ? posterUrl(tmdb.backdrop_path, 'original') : null
  const year = tmdb
    ? ('release_date' in tmdb ? tmdb.release_date : (tmdb as TmdbShow).first_air_date)?.slice(0, 4)
    : ''

  useEffect(() => {
    if (!id || !mediaType) return
    async function load() {
      setLoading(true)
      const [detailRes, watchlistRes] = await Promise.all([
        fetch(`/api/tmdb/${id}?type=${mediaType}&seasons=1`),
        fetch(`/api/watchlist`),
      ])
      const detail = await detailRes.json()
      const watchlist: WatchlistItem[] = await watchlistRes.json()

      setTmdb(detail.tmdb)
      setRatings(detail.ratings ?? {})
      setSeasons(detail.seasons ?? [])

      const found = watchlist.find(
        (w) => w.tmdb_id === parseInt(id) && w.media_type === mediaType
      )
      setWatchlistItem(found ?? null)

      if (found) {
        const epRes = await fetch(`/api/watchlist/${found.id}/episodes`)
        const eps = await epRes.json()
        setEpisodeProgress(Array.isArray(eps) ? eps : [])
      }
      setLoading(false)
    }
    load()
  }, [id, mediaType])

  async function addToWatchlist() {
    if (!tmdb) return
    setSaving(true)
    const res = await fetch('/api/watchlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tmdb_id: parseInt(id),
        media_type: mediaType,
        title,
        poster_path: tmdb.poster_path,
        status: 'plan_to_watch',
        moods: [],
      }),
    })
    const item = await res.json()
    setWatchlistItem(item)
    setSaving(false)
  }

  async function updateStatus(status: WatchStatus) {
    if (!watchlistItem) return
    setSaving(true)
    const res = await fetch(`/api/watchlist/${watchlistItem.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    const updated = await res.json()
    setWatchlistItem(updated)
    setSaving(false)
  }

  async function toggleMood(mood: Mood) {
    if (!watchlistItem) return
    const moods = watchlistItem.moods.includes(mood)
      ? watchlistItem.moods.filter((m) => m !== mood)
      : [...watchlistItem.moods, mood]
    const res = await fetch(`/api/watchlist/${watchlistItem.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moods }),
    })
    const updated = await res.json()
    setWatchlistItem(updated)
  }

  function isEpisodeWatched(season: number, episode: number) {
    return episodeProgress.some(
      (ep) => ep.season_number === season && ep.episode_number === episode
    )
  }

  async function toggleEpisode(season: number, episode: number) {
    if (!watchlistItem) return
    if (isEpisodeWatched(season, episode)) {
      await fetch(`/api/watchlist/${watchlistItem.id}/episodes`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ season_number: season, episode_number: episode }),
      })
      setEpisodeProgress((prev) =>
        prev.filter((ep) => !(ep.season_number === season && ep.episode_number === episode))
      )
    } else {
      const res = await fetch(`/api/watchlist/${watchlistItem.id}/episodes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ episodes: [{ season_number: season, episode_number: episode }] }),
      })
      const added = await res.json()
      setEpisodeProgress((prev) => [...prev, ...added])
      // refresh item to pick up status change
      const itemRes = await fetch(`/api/watchlist`)
      const all: WatchlistItem[] = await itemRes.json()
      const refreshed = all.find((w) => w.id === watchlistItem.id)
      if (refreshed) setWatchlistItem(refreshed)
    }
  }

  async function markSeasonWatched(season: TmdbSeason) {
    if (!watchlistItem || !season.episodes) return
    const episodes = season.episodes
      .filter((ep) => !isEpisodeWatched(season.season_number, ep.episode_number))
      .map((ep) => ({ season_number: season.season_number, episode_number: ep.episode_number }))
    if (episodes.length === 0) return
    const res = await fetch(`/api/watchlist/${watchlistItem.id}/episodes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ episodes }),
    })
    const added = await res.json()
    setEpisodeProgress((prev) => [...prev, ...added])
    const itemRes = await fetch(`/api/watchlist`)
    const all: WatchlistItem[] = await itemRes.json()
    const refreshed = all.find((w) => w.id === watchlistItem.id)
    if (refreshed) setWatchlistItem(refreshed)
  }

  const totalEpisodes = seasons.reduce((acc, s) => acc + (s.episodes?.length ?? s.episode_count), 0)
  const watchedCount = episodeProgress.length

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-32 bg-muted rounded" />
        <div className="h-96 bg-muted rounded-xl" />
      </div>
    )
  }

  if (!tmdb) return <p className="text-muted-foreground">Item not found.</p>

  return (
    <div className="space-y-8">
      <button onClick={() => router.back()} className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-sm transition-colors">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      {/* Hero */}
      <div className="relative rounded-2xl overflow-hidden">
        {backdrop && (
          <div className="absolute inset-0">
            <Image src={backdrop} alt="" fill className="object-cover opacity-20" sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
          </div>
        )}
        <div className="relative flex gap-6 p-6">
          {poster && (
            <div className="relative w-40 h-60 shrink-0 rounded-xl overflow-hidden shadow-2xl">
              <Image src={poster} alt={title} fill className="object-cover" sizes="160px" />
            </div>
          )}
          <div className="flex-1 space-y-4">
            <div>
              <h1 className="text-3xl font-bold">{title}</h1>
              <div className="flex items-center gap-2 mt-1 text-muted-foreground text-sm">
                {year && <span>{year}</span>}
                {'genres' in tmdb && tmdb.genres?.map((g) => (
                  <Badge key={g.id} variant="secondary" className="text-xs">{g.name}</Badge>
                ))}
                {mediaType === 'tv' && 'number_of_seasons' in tmdb && (
                  <span>{tmdb.number_of_seasons} seasons</span>
                )}
              </div>
            </div>

            <RatingBadges ratings={ratings} />

            {tmdb.vote_average > 0 && (
              <span className="text-yellow-400 text-sm">★ {tmdb.vote_average.toFixed(1)} TMDB</span>
            )}

            <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">{overview}</p>

            {mediaType === 'tv' && totalEpisodes > 0 && (
              <div className="space-y-1 max-w-xs">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Progress</span>
                  <span>{watchedCount} / {totalEpisodes} episodes</span>
                </div>
                <Progress value={(watchedCount / totalEpisodes) * 100} className="h-2" />
              </div>
            )}

            <div className="flex items-center gap-3 flex-wrap">
              {!watchlistItem ? (
                <Button onClick={addToWatchlist} disabled={saving}>Add to Watchlist</Button>
              ) : (
                <Select value={watchlistItem.status} onValueChange={(v) => updateStatus(v as WatchStatus)}>
                  <SelectTrigger className="w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {watchlistItem && (
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">Moods</p>
                <div className="flex flex-wrap gap-1.5">
                  {MOODS.map((m) => (
                    <button
                      key={m}
                      onClick={() => toggleMood(m)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                        watchlistItem.moods?.includes(m)
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'border-border text-muted-foreground hover:border-foreground'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Episode tracker */}
      {mediaType === 'tv' && seasons.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Episodes</h2>
          <Accordion multiple className="space-y-2">
            {seasons.map((season) => {
              const eps = season.episodes ?? []
              const watched = eps.filter((ep) => isEpisodeWatched(season.season_number, ep.episode_number)).length
              const allWatched = eps.length > 0 && watched === eps.length

              return (
                <AccordionItem
                  key={season.season_number}
                  value={`s${season.season_number}`}
                  className="border border-border/50 rounded-xl px-4 bg-card"
                >
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center gap-3 flex-1">
                      <span className="font-medium">{season.name || `Season ${season.season_number}`}</span>
                      <span className="text-sm text-muted-foreground">{watched}/{eps.length} episodes</span>
                      {allWatched && <Check className="h-4 w-4 text-green-400" />}
                    </div>
                    {watchlistItem && eps.length > 0 && !allWatched && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mr-3 text-xs h-7"
                        onClick={(e) => { e.stopPropagation(); markSeasonWatched(season) }}
                      >
                        Mark all watched
                      </Button>
                    )}
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-1 pb-2">
                      {eps.map((ep) => {
                        const watched = isEpisodeWatched(season.season_number, ep.episode_number)
                        return (
                          <div
                            key={ep.episode_number}
                            className="flex items-center gap-3 py-1.5 hover:bg-accent/50 rounded-lg px-2 cursor-pointer transition-colors"
                            onClick={() => watchlistItem && toggleEpisode(season.season_number, ep.episode_number)}
                          >
                            <div className={`h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              watched ? 'bg-primary border-primary' : 'border-border'
                            }`}>
                              {watched && <Check className="h-3 w-3 text-primary-foreground" />}
                            </div>
                            <span className="text-sm text-muted-foreground w-8 shrink-0">
                              E{ep.episode_number}
                            </span>
                            <span className={`text-sm flex-1 ${watched ? 'text-muted-foreground line-through' : ''}`}>
                              {ep.name}
                            </span>
                            {ep.runtime && (
                              <span className="text-xs text-muted-foreground">{ep.runtime}m</span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              )
            })}
          </Accordion>
        </div>
      )}
    </div>
  )
}
