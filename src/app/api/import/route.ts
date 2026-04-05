import { NextRequest, NextResponse } from 'next/server'
import { searchTmdb } from '@/lib/tmdb'
import { supabase } from '@/lib/supabase'

interface GoogleSavedItem {
  title?: string
  url?: string
  note?: string
}

function extractTitlesFromGoogleTakeout(json: unknown): string[] {
  const titles: string[] = []

  // Google Takeout "Saved" format: array of items or nested structure
  const items: GoogleSavedItem[] = Array.isArray(json)
    ? json
    : (json as any)?.items ?? (json as any)?.saved ?? []

  for (const item of items) {
    const t = item.title ?? item.note ?? ''
    if (t) titles.push(t.trim())
  }

  return [...new Set(titles)].filter(Boolean)
}

// POST /api/import
// body: { items: [{title, url?, note?}] } — parsed from Google Takeout JSON
// or body: { raw: <google-takeout-json-string> }
export async function POST(req: NextRequest) {
  const body = await req.json()

  let titles: string[] = []

  if (body.raw) {
    try {
      const parsed = JSON.parse(body.raw)
      titles = extractTitlesFromGoogleTakeout(parsed)
    } catch {
      return NextResponse.json({ error: 'Invalid JSON in raw field' }, { status: 400 })
    }
  } else if (Array.isArray(body.items)) {
    titles = (body.items as GoogleSavedItem[]).map((i) => i.title ?? '').filter(Boolean)
  } else {
    return NextResponse.json({ error: 'Provide raw or items array' }, { status: 400 })
  }

  if (titles.length === 0) {
    return NextResponse.json({ error: 'No titles found to import' }, { status: 400 })
  }

  const matched = []
  const unmatched = []

  for (const title of titles.slice(0, 100)) { // cap at 100 per import
    try {
      const results = await searchTmdb(title)
      if (results.length > 0) {
        matched.push({ title, match: results[0] })
      } else {
        unmatched.push(title)
      }
    } catch {
      unmatched.push(title)
    }
  }

  return NextResponse.json({ matched, unmatched })
}

// PUT /api/import — confirm and persist matched items
export async function PUT(req: NextRequest) {
  const { items } = await req.json()

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: 'items array required' }, { status: 400 })
  }

  const rows = items.map((item: any) => ({
    tmdb_id: item.tmdb_id,
    media_type: item.media_type,
    title: item.title,
    poster_path: item.poster_path ?? null,
    status: 'plan_to_watch' as const,
    moods: [],
  }))

  const { data, error } = await supabase
    .from('watchlist_items')
    .upsert(rows, { onConflict: 'tmdb_id,media_type' })
    .select()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ imported: data?.length ?? 0, items: data })
}
