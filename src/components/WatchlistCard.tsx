'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Tv, Film, Trash2 } from 'lucide-react'
import { posterUrl } from '@/lib/tmdb'
import StatusBadge from './StatusBadge'
import type { WatchlistItem } from '@/lib/types'
import { Button } from '@/components/ui/button'

interface Props {
  item: WatchlistItem
  episodeCount?: number
  totalEpisodes?: number
  onDelete?: (id: string) => void
}

export default function WatchlistCard({ item, episodeCount, totalEpisodes, onDelete }: Props) {
  const poster = posterUrl(item.poster_path, 'w342')
  const isShow = item.media_type === 'tv'
  const progress = totalEpisodes && totalEpisodes > 0 ? (episodeCount ?? 0) / totalEpisodes : null

  return (
    <div className="group relative rounded-xl overflow-hidden bg-card border border-border/50 hover:border-border transition-all hover:shadow-lg hover:shadow-black/20">
      <Link href={`/item/${item.tmdb_id}?type=${item.media_type}`}>
        <div className="relative aspect-[2/3] bg-muted">
          {poster ? (
            <Image
              src={poster}
              alt={item.title}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 16vw"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              {isShow ? <Tv className="h-10 w-10" /> : <Film className="h-10 w-10" />}
            </div>
          )}
          {progress !== null && (
            <div className="absolute bottom-0 inset-x-0 h-1 bg-black/40">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          )}
        </div>

        <div className="p-3 space-y-2">
          <p className="text-sm font-medium leading-tight line-clamp-2">{item.title}</p>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <StatusBadge status={item.status} />
            {isShow && episodeCount !== undefined && totalEpisodes !== undefined && (
              <span className="text-xs text-muted-foreground">{episodeCount}/{totalEpisodes} ep</span>
            )}
          </div>
          {item.moods?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {item.moods.slice(0, 2).map((m) => (
                <span key={m} className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>

      {onDelete && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity h-7 w-7 bg-black/60 hover:bg-red-500/80 text-white"
          onClick={(e) => {
            e.preventDefault()
            onDelete(item.id)
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  )
}
