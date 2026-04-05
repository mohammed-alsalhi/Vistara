'use client'

import { useEffect, useState, useCallback } from 'react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import WatchlistCard from '@/components/WatchlistCard'
import type { WatchlistItem, WatchStatus, MediaType, Mood } from '@/lib/types'
import { MOODS } from '@/lib/types'

const STATUS_TABS: { value: 'all' | WatchStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'watching', label: 'Watching' },
  { value: 'plan_to_watch', label: 'Plan to Watch' },
  { value: 'watched', label: 'Watched' },
  { value: 'dropped', label: 'Dropped' },
]

export default function HomePage() {
  const [items, setItems] = useState<WatchlistItem[]>([])
  const [status, setStatus] = useState<'all' | WatchStatus>('all')
  const [mediaType, setMediaType] = useState<'all' | MediaType>('all')
  const [mood, setMood] = useState<'all' | Mood>('all')
  const [sort, setSort] = useState<'recent' | 'az'>('recent')
  const [loading, setLoading] = useState(true)

  const fetchItems = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (status !== 'all') params.set('status', status)
    if (mediaType !== 'all') params.set('type', mediaType)
    if (mood !== 'all') params.set('mood', mood)

    const res = await fetch(`/api/watchlist?${params}`)
    const data = await res.json()
    setItems(Array.isArray(data) ? data : [])
    setLoading(false)
  }, [status, mediaType, mood])

  useEffect(() => { fetchItems() }, [fetchItems])

  const sorted = [...items].sort((a, b) => {
    if (sort === 'az') return a.title.localeCompare(b.title)
    return new Date(b.added_at).getTime() - new Date(a.added_at).getTime()
  })

  async function handleDelete(id: string) {
    await fetch(`/api/watchlist/${id}`, { method: 'DELETE' })
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold">My Watchlist</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={mediaType} onValueChange={(v) => setMediaType(v as 'all' | MediaType)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="movie">Movies</SelectItem>
              <SelectItem value="tv">Shows</SelectItem>
            </SelectContent>
          </Select>

          <Select value={mood} onValueChange={(v) => setMood(v as 'all' | Mood)}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Filter mood" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All moods</SelectItem>
              {MOODS.map((m) => (
                <SelectItem key={m} value={m}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={(v) => setSort(v as 'recent' | 'az')}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Recently added</SelectItem>
              <SelectItem value="az">A – Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs value={status} onValueChange={(v) => setStatus(v as 'all' | WatchStatus)}>
        <TabsList>
          {STATUS_TABS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value}>{label}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <div className="text-center py-24 text-muted-foreground">
          <p className="text-lg">Nothing here yet.</p>
          <p className="text-sm mt-1">Search for movies and shows to add them to your list.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {sorted.map((item) => (
            <WatchlistCard key={item.id} item={item} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  )
}
