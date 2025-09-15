'use client'

import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface CreateDiagramButtonProps {
  href?: string
  variant?: 'default' | 'outline' | 'ghost' | 'secondary' | 'destructive'
  size?: 'sm' | 'default' | 'lg'
  className?: string
}

export function CreateDiagramButton({ 
  href = '/diagram/new',
  variant = 'default',
  size = 'default',
  className 
}: CreateDiagramButtonProps) {
  return (
    <Button asChild variant={variant} size={size} className={className}>
      <Link href={href}>
        <Plus className="w-4 h-4 mr-2" />
        New Diagram
      </Link>
    </Button>
  )
}
