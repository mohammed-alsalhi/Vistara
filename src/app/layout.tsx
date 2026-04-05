import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import { TooltipProvider } from '@/components/ui/tooltip'
import Nav from '@/components/Nav'

const geist = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Vistara — Watchlist',
  description: 'Track movies and shows you want to watch',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased dark`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <TooltipProvider>
          <Nav />
          <main className="flex-1 container mx-auto px-4 py-8 max-w-7xl">{children}</main>
        </TooltipProvider>
      </body>
    </html>
  )
}
