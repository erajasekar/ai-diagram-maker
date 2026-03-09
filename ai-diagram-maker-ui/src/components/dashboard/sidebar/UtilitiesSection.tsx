'use client'

import { Palette } from 'lucide-react'
import { SidebarNavLinkSection } from './SidebarNavLinkSection'

export function UtilitiesSection() {
  return (
    <SidebarNavLinkSection
      groupLabel="Utilities"
      items={[
        {
          href: '/utilities/colors',
          label: 'Color Palette',
          icon: <Palette className="w-4 h-4" />,
        },
      ]}
    />
  )
}
