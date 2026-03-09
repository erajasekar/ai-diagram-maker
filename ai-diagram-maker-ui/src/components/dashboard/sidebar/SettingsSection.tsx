'use client'

import { Settings } from 'lucide-react'
import { SidebarNavLinkSection } from './SidebarNavLinkSection'

export function SettingsSection() {
  return (
    <SidebarNavLinkSection
      groupLabel="Settings"
      items={[
        {
          href: '/settings',
          label: 'Settings',
          icon: <Settings className="w-4 h-4" />,
        },
      ]}
    />
  )
}
