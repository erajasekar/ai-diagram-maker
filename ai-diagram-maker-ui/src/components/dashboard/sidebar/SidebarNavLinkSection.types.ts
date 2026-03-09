import type { ReactNode } from 'react'

export interface SidebarNavLinkItem {
  href: string
  label: string
  icon: ReactNode
}

export interface SidebarNavLinkSectionProps {
  groupLabel: string
  items: SidebarNavLinkItem[]
}
