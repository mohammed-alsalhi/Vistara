'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'
import { Upload, Loader2, Check, X, Film, Tv } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { posterUrl } from '@/lib/tmdb'
import type { TmdbSearchResult } from '@/lib/types'

interface MatchedItem {
  title: string
  match: TmdbSearchResult
}

export default function ImportPage() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [stage, setStage] = useState<'upload' | 'preview' | 'done'>('upload')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [matched, setMatched] = useState<MatchedItem[]>([])
  const [unmatched, setUnmatched] = useState<string[]>([])
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [importing, setImporting] = useState(false)
  const [importedCount, setImportedCount] = useState(0)

  async function handleFile(file: File) {
    setLoading(true)
    setError('')
    try {
      const raw = await file.text()
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Import failed')
      setMatched(data.matched ?? [])
      setUnmatched(data.unmatched ?? [])
      setSelected(new Set((data.matched ?? []).map((_: MatchedItem, i: number) => i)))
      setStage('preview')
    } catch (e: any) {
      setError(e.message)
    }
    setLoading(false)
  }

  async function confirmImport() {
    setImporting(true)
    const items = matched
      .filter((_, i) => selected.has(i))
      .map(({ match }) => ({
        tmdb_id: match.id,
        media_type: match.media_type,
        title: match.title,
        poster_path: match.poster_path,
      }))

    const res = await fetch('/api/import', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    })
    const data = await res.json()
    setImportedCount(data.imported ?? 0)
    setStage('done')
    setImporting(false)
  }

  function toggleSelect(i: number) {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(i) ? next.delete(i) : next.add(i)
      return next
    })
  }

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Import from Google Collections</h1>
        <p className="text-muted-foreground text-sm">
          Export your saved movies/shows via Google Takeout, then upload the JSON file here.
        </p>
      </div>

      {stage === 'upload' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-4">
            <Upload className="h-10 w-10 mx-auto text-muted-foreground" />
            <div>
              <p className="font-medium">Drop your Google Takeout JSON here</p>
              <p className="text-sm text-muted-foreground mt-1">
                File is parsed locally — your data stays on your device.
              </p>
            </div>
            <Button onClick={() => fileInputRef.current?.click()} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {loading ? 'Matching...' : 'Choose file'}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </div>

          {error && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm p-3">
              {error}
            </div>
          )}

          <div className="rounded-xl border border-border/50 bg-card p-4 space-y-2 text-sm">
            <p className="font-medium">How to get your Google Takeout file:</p>
            <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
              <li>Go to takeout.google.com</li>
              <li>Select only "Saved" under Google services</li>
              <li>Download and extract the ZIP</li>
              <li>Upload the JSON file from the "Saved" folder here</li>
            </ol>
          </div>
        </div>
      )}

      {stage === 'preview' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">
                {matched.length} items matched · {unmatched.length} not found
              </p>
              <p className="text-sm text-muted-foreground">{selected.size} selected for import</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStage('upload')}>Back</Button>
              <Button onClick={confirmImport} disabled={importing || selected.size === 0}>
                {importing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Import {selected.size} items
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            {matched.map(({ title, match }, i) => {
              const poster = posterUrl(match.poster_path, 'w342')
              const year = (match.release_date ?? match.first_air_date ?? '').slice(0, 4)
              const isSelected = selected.has(i)

              return (
                <div
                  key={i}
                  className={`flex items-center gap-4 p-3 rounded-lg border transition-colors cursor-pointer ${
                    isSelected ? 'border-primary/50 bg-primary/5' : 'border-border/50 bg-card'
                  }`}
                  onClick={() => toggleSelect(i)}
                >
                  <div className={`h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                    isSelected ? 'bg-primary border-primary' : 'border-border'
                  }`}>
                    {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                  </div>

                  <div className="relative w-10 h-14 shrink-0 rounded overflow-hidden bg-muted">
                    {poster ? (
                      <Image src={poster} alt={match.title} fill className="object-cover" sizes="40px" />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        {match.media_type === 'tv' ? <Tv className="h-4 w-4 text-muted-foreground" /> : <Film className="h-4 w-4 text-muted-foreground" />}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{match.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {match.media_type === 'tv' ? 'Show' : 'Movie'} · {year}
                      {title !== match.title && ` · matched from "${title}"`}
                    </p>
                  </div>

                  {match.vote_average > 0 && (
                    <span className="text-xs text-yellow-400 shrink-0">★ {match.vote_average.toFixed(1)}</span>
                  )}
                </div>
              )
            })}
          </div>

          {unmatched.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Could not match ({unmatched.length})</p>
              <div className="flex flex-wrap gap-2">
                {unmatched.map((title) => (
                  <span key={title} className="text-xs bg-muted text-muted-foreground px-2.5 py-1 rounded-full flex items-center gap-1">
                    <X className="h-3 w-3" /> {title}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {stage === 'done' && (
        <div className="text-center py-20 space-y-4">
          <div className="h-16 w-16 rounded-full bg-green-500/15 flex items-center justify-center mx-auto">
            <Check className="h-8 w-8 text-green-400" />
          </div>
          <div>
            <p className="text-xl font-semibold">{importedCount} items imported!</p>
            <p className="text-muted-foreground text-sm mt-1">They've been added to your watchlist.</p>
          </div>
          <div className="flex justify-center gap-3">
            <Button variant="outline" onClick={() => setStage('upload')}>Import more</Button>
            <a href="/" className="inline-flex items-center justify-center rounded-lg px-2.5 h-8 text-sm font-medium bg-primary text-primary-foreground transition-all">Go to watchlist</a>
          </div>
        </div>
      )}
    </div>
  )
}
