import { Badge } from '@/components/ui/badge'
import type { WatchStatus } from '@/lib/types'

const config: Record<WatchStatus, { label: string; className: string }> = {
  plan_to_watch: { label: 'Plan to Watch', className: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
  watching: { label: 'Watching', className: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
  watched: { label: 'Watched', className: 'bg-green-500/15 text-green-400 border-green-500/30' },
  dropped: { label: 'Dropped', className: 'bg-red-500/15 text-red-400 border-red-500/30' },
}

export default function StatusBadge({ status }: { status: WatchStatus }) {
  const { label, className } = config[status]
  return (
    <Badge variant="outline" className={className}>
      {label}
    </Badge>
  )
}
