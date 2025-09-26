'use client'

import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useEffect, useState } from 'react'

export function ThemeToggle() {
  const [currentTheme, setCurrentTheme] = useState<'light' | 'dark'>('light')
  const [mounted, setMounted] = useState(false)

  // Initialize theme from localStorage on client side
  useEffect(() => {
    setMounted(true)
    const storedTheme = localStorage.getItem('ai-diagram-maker-theme') as 'light' | 'dark' | null
    const initialTheme = storedTheme || 'light'
    setCurrentTheme(initialTheme)
  }, [])

  const handleThemeToggle = () => {
    const newTheme = currentTheme === 'light' ? 'dark' : 'light'
    const html = document.documentElement
    html.classList.remove('light', 'dark')
    html.classList.add(newTheme)
    localStorage.setItem('ai-diagram-maker-theme', newTheme)
    setCurrentTheme(newTheme)
  }

  // Don't render until mounted to prevent hydration mismatch
  if (!mounted) {
    return (
      <Button 
        variant="ghost" 
        size="sm" 
        className="h-9 w-9 px-0 text-white/90 hover:text-white hover:bg-white/10 transition-colors opacity-50"
        disabled
      >
        <Sun className="h-[1.2rem] w-[1.2rem]" />
        <span className="sr-only">Loading theme toggle</span>
      </Button>
    )
  }

  return (
    <Button 
      variant="ghost" 
      size="sm" 
      onClick={handleThemeToggle}
      className="h-9 w-9 px-0 text-white/90 hover:text-white hover:bg-white/10 transition-colors"
      title={`Switch to ${currentTheme === 'light' ? 'dark' : 'light'} mode`}
    >
      <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      <span className="sr-only">Toggle theme</span>
    </Button>
  )
}
