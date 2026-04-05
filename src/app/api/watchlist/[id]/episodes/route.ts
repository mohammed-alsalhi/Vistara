import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// GET /api/watchlist/[id]/episodes
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { data, error } = await supabase
    .from('episode_progress')
    .select('*')
    .eq('watchlist_item_id', id)
    .order('season_number')
    .order('episode_number')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// POST /api/watchlist/[id]/episodes — mark episode(s) watched
// body: { episodes: [{season_number, episode_number}] }
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { episodes } = await req.json()

  if (!Array.isArray(episodes) || episodes.length === 0) {
    return NextResponse.json({ error: 'episodes array required' }, { status: 400 })
  }

  const rows = episodes.map((ep: { season_number: number; episode_number: number }) => ({
    watchlist_item_id: id,
    season_number: ep.season_number,
    episode_number: ep.episode_number,
  }))

  const { data, error } = await supabase
    .from('episode_progress')
    .upsert(rows, { onConflict: 'watchlist_item_id,season_number,episode_number' })
    .select()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Auto-update item status to 'watching' if it was 'plan_to_watch'
  await supabase
    .from('watchlist_items')
    .update({ status: 'watching' })
    .eq('id', id)
    .eq('status', 'plan_to_watch')

  return NextResponse.json(data, { status: 201 })
}

// DELETE /api/watchlist/[id]/episodes — unmark episode
// body: { season_number, episode_number }
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { season_number, episode_number } = await req.json()

  const { error } = await supabase
    .from('episode_progress')
    .delete()
    .eq('watchlist_item_id', id)
    .eq('season_number', season_number)
    .eq('episode_number', episode_number)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return new NextResponse(null, { status: 204 })
}
