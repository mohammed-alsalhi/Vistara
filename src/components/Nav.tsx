'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Film, Search, Upload, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

const links = [
  { href: '/', label: 'Watchlist', icon: Film },
  { href: '/search', label: 'Search', icon: Search },
  { href: '/mood', label: 'Mood Pick', icon: Sparkles },
  { href: '/import', label: 'Import', icon: Upload },
]

export default function Nav() {
  const pathname = usePathname()

  return (
    <header className="border-b border-border/50 bg-background/80 backdrop-blur sticky top-0 z-50">
      <div className="container mx-auto px-4 max-w-7xl flex items-center gap-6 h-14">
        <Link href="/" className="font-bold text-lg tracking-tight">
          Vistara
        </Link>
        <nav className="flex items-center gap-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors',
                pathname === href
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
