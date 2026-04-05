'use client'

import { useState, useCallback, useRef } from 'react'
import Image from 'next/image'
import { Search, Plus, Check, Film, Tv } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { posterUrl } from '@/lib/tmdb'
import type { TmdbSearchResult, WatchStatus } from '@/lib/types'
import { MOODS } from '@/lib/types'
import StatusBadge from '@/components/StatusBadge'

const STATUS_OPTIONS: WatchStatus[] = ['plan_to_watch', 'watching', 'watched', 'dropped']
const STATUS_LABELS: Record<WatchStatus, string> = {
  plan_to_watch: 'Plan to Watch',
  watching: 'Watching',
  watched: 'Watched',
  dropped: 'Dropped',
}

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<TmdbSearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [added, setAdded] = useState<Set<number>>(new Set())
  const [dialogItem, setDialogItem] = useState<TmdbSearchResult | null>(null)
  const [addStatus, setAddStatus] = useState<WatchStatus>('plan_to_watch')
  const [addMoods, setAddMoods] = useState<string[]>([])
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleSearch = useCallback((q: string) => {
    setQuery(q)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (q.length < 2) { setResults([]); return }
    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      setResults(Array.isArray(data) ? data : [])
      setLoading(false)
    }, 350)
  }, [])

  async function handleAdd() {
    if (!dialogItem) return
    await fetch('/api/watchlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tmdb_id: dialogItem.id,
        media_type: dialogItem.media_type,
        title: dialogItem.title,
        poster_path: dialogItem.poster_path,
        status: addStatus,
        moods: addMoods,
      }),
    })
    setAdded((prev) => new Set(prev).add(dialogItem.id))
    setDialogItem(null)
    setAddMoods([])
    setAddStatus('plan_to_watch')
  }

  function toggleMood(m: string) {
    setAddMoods((prev) => prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m])
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold">Search</h1>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search movies and shows..."
          className="pl-9"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          autoFocus
        />
      </div>

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-2">
          {results.map((result) => {
            const poster = posterUrl(result.poster_path, 'w342')
            const year = (result.release_date ?? result.first_air_date ?? '').slice(0, 4)
            const isAdded = added.has(result.id)

            return (
              <div
                key={result.id}
                className="flex items-center gap-4 p-3 rounded-lg border border-border/50 bg-card hover:border-border transition-colors"
              >
                <div className="relative w-12 h-16 shrink-0 rounded overflow-hidden bg-muted">
                  {poster ? (
                    <Image src={poster} alt={result.title} fill className="object-cover" sizes="48px" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      {result.media_type === 'tv' ? <Tv className="h-5 w-5" /> : <Film className="h-5 w-5" />}
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{result.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-muted-foreground capitalize">{result.media_type === 'tv' ? 'Show' : 'Movie'}</span>
                    {year && <span className="text-xs text-muted-foreground">{year}</span>}
                    {result.vote_average > 0 && (
                      <span className="text-xs text-yellow-400">★ {result.vote_average.toFixed(1)}</span>
                    )}
                  </div>
                  {result.overview && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{result.overview}</p>
                  )}
                </div>

                <Button
                  size="sm"
                  variant={isAdded ? 'outline' : 'default'}
                  onClick={() => !isAdded && setDialogItem(result)}
                  disabled={isAdded}
                >
                  {isAdded ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {isAdded ? 'Added' : 'Add'}
                </Button>
              </div>
            )
          })}
        </div>
      )}

      {!loading && query.length >= 2 && results.length === 0 && (
        <p className="text-center text-muted-foreground py-12">No results for "{query}"</p>
      )}

      <Dialog open={!!dialogItem} onOpenChange={(open) => !open && setDialogItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add to watchlist</DialogTitle>
          </DialogHeader>
          {dialogItem && (
            <div className="space-y-4">
              <p className="font-medium">{dialogItem.title}</p>

              <div className="space-y-1.5">
                <label className="text-sm text-muted-foreground">Status</label>
                <Select value={addStatus} onValueChange={(v) => setAddStatus(v as WatchStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm text-muted-foreground">Moods (optional)</label>
                <div className="flex flex-wrap gap-1.5">
                  {MOODS.map((m) => (
                    <button
                      key={m}
                      onClick={() => toggleMood(m)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                        addMoods.includes(m)
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'border-border text-muted-foreground hover:border-foreground'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <Button className="w-full" onClick={handleAdd}>Add to Watchlist</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
