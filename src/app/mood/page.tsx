'use client'

import { useState } from 'react'
import { Sparkles, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import WatchlistCard from '@/components/WatchlistCard'
import type { WatchlistItem, Mood } from '@/lib/types'
import { MOODS } from '@/lib/types'

export default function MoodPage() {
  const [selectedMood, setSelectedMood] = useState<string>('')
  const [customMood, setCustomMood] = useState('')
  const [recommendations, setRecommendations] = useState<WatchlistItem[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [asked, setAsked] = useState(false)

  async function getMoodPick() {
    const mood = selectedMood || customMood.trim()
    if (!mood) return
    setLoading(true)
    setAsked(true)
    const res = await fetch('/api/mood', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mood, count: 6 }),
    })
    const data = await res.json()
    setRecommendations(data.recommendations ?? [])
    setMessage(data.message ?? '')
    setLoading(false)
  }

  const activeMood = selectedMood || customMood.trim()

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-primary" /> Mood Pick
        </h1>
        <p className="text-muted-foreground text-sm">
          Tell me how you feel and I'll suggest what to watch from your list.
        </p>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <button
              key={m}
              onClick={() => { setSelectedMood(selectedMood === m ? '' : m); setCustomMood('') }}
              className={`px-4 py-2 rounded-full border text-sm transition-all ${
                selectedMood === m
                  ? 'bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20'
                  : 'border-border text-muted-foreground hover:border-foreground hover:text-foreground'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex gap-2 max-w-sm">
          <Input
            placeholder="Or describe your mood..."
            value={customMood}
            onChange={(e) => { setCustomMood(e.target.value); setSelectedMood('') }}
            onKeyDown={(e) => e.key === 'Enter' && getMoodPick()}
          />
        </div>

        <Button
          onClick={getMoodPick}
          disabled={loading || !activeMood}
          className="gap-2"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? 'Thinking...' : 'Find something to watch'}
        </Button>
      </div>

      {asked && !loading && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">
            {recommendations.length > 0
              ? `Picks for "${activeMood}" mood`
              : message || 'No recommendations found.'}
          </h2>

          {recommendations.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {recommendations.map((item) => (
                <WatchlistCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
