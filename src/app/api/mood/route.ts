import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { supabase } from '@/lib/supabase'
import type { WatchlistItem } from '@/lib/types'

const client = new Anthropic()

// POST /api/mood
// body: { mood: string, count?: number }
// Returns watchlist item IDs recommended for the given mood
export async function POST(req: NextRequest) {
  const { mood, count = 5 } = await req.json()
  if (!mood) return NextResponse.json({ error: 'mood required' }, { status: 400 })

  // Fetch unwatched items from the watchlist
  const { data: items, error } = await supabase
    .from('watchlist_items')
    .select('id, title, media_type, moods, status')
    .in('status', ['plan_to_watch', 'watching'])

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!items || items.length === 0) {
    return NextResponse.json({ recommendations: [], message: 'Your watchlist is empty.' })
  }

  const listForPrompt = (items as WatchlistItem[])
    .map((item) => `- [${item.id}] ${item.title} (${item.media_type})${item.moods?.length ? ` — moods: ${item.moods.join(', ')}` : ''}`)
    .join('\n')

  const message = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 512,
    messages: [
      {
        role: 'user',
        content: `You are a movie and TV show recommendation assistant. The user is in a "${mood}" mood. Based on the following watchlist, recommend up to ${count} items that best match this mood. Return ONLY a JSON array of IDs (strings) from the list below, ordered from best match to worst. No explanation.

Watchlist:
${listForPrompt}

Return only valid JSON, e.g.: ["id1", "id2", "id3"]`,
      },
    ],
  })

  try {
    const text = message.content[0].type === 'text' ? message.content[0].text : '[]'
    const ids: string[] = JSON.parse(text.trim())
    const recommended = (items as WatchlistItem[]).filter((item) => ids.includes(item.id))
    return NextResponse.json({ recommendations: recommended, mood })
  } catch {
    return NextResponse.json({ recommendations: [], mood, message: 'Could not parse recommendations.' })
  }
}
