'use client'

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar'
import Link from 'next/link'
import type { ReactNode } from 'react'

export interface SidebarNavLinkItem {
  href: string
  label: string
  icon: ReactNode
}

interface SidebarNavLinkSectionProps {
  groupLabel: string
  items: SidebarNavLinkItem[]
}

/**
 * Reusable sidebar section that renders a group label and one or more nav links (icon + label).
 * Used by UtilitiesSection and SettingsSection to avoid repeating the same structure.
 */
export function SidebarNavLinkSection({ groupLabel, items }: SidebarNavLinkSectionProps) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map(({ href, label, icon }) => (
            <SidebarMenuItem key={href}>
              <SidebarMenuButton asChild>
                <Link href={href}>
                  {icon}
                  <span>{label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
