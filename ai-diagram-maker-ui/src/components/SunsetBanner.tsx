'use client'

import { usePathname } from 'next/navigation'
import { TriangleAlert } from 'lucide-react'
import { isSunsetModeEnabled, SUNSET_COPY } from '@/lib/sunset'

/**
 * App-wide shutdown notice (sunset mode only). Sticky, with a fixed height exposed as
 * `--sunset-banner-height` (see globals.css) so full-height layouts and the sticky header
 * can offset themselves. Not shown on /login, which has its own notice.
 */
export function SunsetBanner() {
  const pathname = usePathname()

  if (!isSunsetModeEnabled() || pathname === '/login') {
    return null
  }

  return (
    <div
      data-sunset-banner
      role="status"
      className="sticky top-0 z-[60] flex h-[var(--sunset-banner-height)] items-center justify-center overflow-hidden border-b border-amber-300 bg-amber-50 px-3 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950 dark:text-amber-100"
    >
      <p className="line-clamp-2 flex items-center gap-2 text-center text-xs leading-snug sm:text-sm">
        <TriangleAlert className="hidden size-4 shrink-0 sm:block" aria-hidden="true" />
        <span>
          <strong className="font-semibold">{SUNSET_COPY.bannerTitle}</strong>{' '}
          Export the diagrams you want to keep: open a diagram and use <strong>Export</strong>.
        </span>
      </p>
    </div>
  )
}
