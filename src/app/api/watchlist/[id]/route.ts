import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import type { WatchStatus, Mood } from '@/lib/types'

// PATCH /api/watchlist/[id] — update status, moods, watched_at
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await req.json()
  const updates: Record<string, unknown> = {}

  if (body.status) updates.status = body.status as WatchStatus
  if (body.moods !== undefined) updates.moods = body.moods as Mood[]
  if (body.status === 'watched') updates.watched_at = new Date().toISOString()
  if (body.status && body.status !== 'watched') updates.watched_at = null

  const { data, error } = await supabase
    .from('watchlist_items')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// DELETE /api/watchlist/[id]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { error } = await supabase.from('watchlist_items').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return new NextResponse(null, { status: 204 })
}
