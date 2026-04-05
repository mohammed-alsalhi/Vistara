import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import type { WatchStatus, Mood, MediaType } from '@/lib/types'

// GET /api/watchlist — list all items, optional ?status=&type=
export async function GET(req: NextRequest) {
  const status = req.nextUrl.searchParams.get('status') as WatchStatus | null
  const type = req.nextUrl.searchParams.get('type') as MediaType | null
  const mood = req.nextUrl.searchParams.get('mood')

  let query = supabase.from('watchlist_items').select('*').order('added_at', { ascending: false })
  if (status) query = query.eq('status', status)
  if (type) query = query.eq('media_type', type)
  if (mood) query = query.contains('moods', [mood])

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// POST /api/watchlist — add item
export async function POST(req: NextRequest) {
  const body = await req.json()
  const { tmdb_id, media_type, title, poster_path, status, moods } = body

  if (!tmdb_id || !media_type || !title) {
    return NextResponse.json({ error: 'tmdb_id, media_type, title required' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('watchlist_items')
    .upsert(
      {
        tmdb_id,
        media_type,
        title,
        poster_path: poster_path ?? null,
        status: status ?? 'plan_to_watch',
        moods: moods ?? [],
      },
      { onConflict: 'tmdb_id,media_type' }
    )
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
