'use client'

import { User } from '@supabase/supabase-js'
import UserProfile from './UserProfile'
import Link from 'next/link'
import Image from 'next/image'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Plus, HelpCircle } from 'lucide-react'

interface HeaderProps {
  user: User
  showBackButton?: boolean
  backHref?: string
  hideNewDiagramButton?: boolean
}

export default function Header({ user, showBackButton = false, backHref = "/dashboard", hideNewDiagramButton = false }: HeaderProps) {
  return (
    <header className="bg-gradient-to-r from-[#1798A3] to-[#355CA8] dark:from-[#0d7377] dark:to-[#1e3a8a] shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Left side - Logo and optional back button */}
          <div className="flex items-center space-x-2 sm:space-x-6">
            <div className="flex items-center">
              <Image
                src="/horizontal-logo-white-transparent.png"
                alt="AI Diagram Maker"
                width={1600}
                height={200}
                className="h-16 sm:h-20 md:h-24 lg:h-26 w-auto"
                priority
              />
            </div>
            {showBackButton && (
              <Link 
                href={backHref}
                className="text-white/80 hover:text-white transition-colors flex items-center space-x-2 bg-white/10 hover:bg-white/20 px-2 sm:px-3 py-1.5 rounded-lg backdrop-blur-sm"
                title="Go to Dashboard"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 0h7v7h-7v-7z" />
                </svg>
                <span className="hidden sm:inline text-sm font-medium">Dashboard</span>
              </Link>
            )}
          </div>

          {/* Right side - Navigation and User Profile */}
          <div className="flex items-center space-x-2 md:space-x-4">
            {!hideNewDiagramButton && (
              <Button asChild className="hidden md:flex bg-white/15 hover:bg-white/25 text-white border-white/20 hover:border-white/30 backdrop-blur-sm shadow-sm hover:shadow-md transition-all duration-200">
                <Link 
                  href="/diagram/new"
                  title="Create New Diagram"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  <span className="font-medium">Create Diagram</span>
                </Link>
              </Button>
            )}
            
            {/* Help Button */}
            <Button 
              variant="ghost" 
              size="icon"
              className="text-white/80 hover:text-white hover:bg-white/10 transition-all duration-200"
              title="Help & Documentation"
              onClick={() => window.open('https://www.aidiagrammaker.com/user-guide', '_blank')}
            >
              <HelpCircle className="w-5 h-5" />
            </Button>
            
            <ThemeToggle variant="header" />
            <UserProfile user={user} />
          </div>
        </div>
      </div>
    </header>
  )
}
