'use client'

import { User } from '@supabase/supabase-js'
import UserProfile from './UserProfile'
import Link from 'next/link'
import Image from 'next/image'

interface HeaderProps {
  user: User
  showBackButton?: boolean
  backHref?: string
}

export default function Header({ user, showBackButton = false, backHref = "/dashboard" }: HeaderProps) {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Left side - Logo/Title and optional back button */}
          <div className="flex items-center space-x-4">
            {showBackButton && (
              <Link 
                href={backHref}
                className="text-gray-600 hover:text-gray-900 transition-colors flex items-center space-x-1"
                title="Go to Dashboard"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 0h7v7h-7v-7z" />
                </svg>
                <span className="text-sm font-medium">Dashboard</span>
              </Link>
            )}
            <div className="flex items-center">
              <Image
                src="/horizontal-logo-no-tag.png"
                alt="AI Diagram Maker"
                width={1600}
                height={200}
                className="h-24 md:h-28 lg:h-32 w-auto"
                priority
              />
            </div>
          </div>

          {/* Right side - Navigation and User Profile */}
          <div className="flex items-center space-x-4">
            <UserProfile user={user} />
          </div>
        </div>
      </div>
    </header>
  )
}
