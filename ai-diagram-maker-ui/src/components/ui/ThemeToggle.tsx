'use client'

import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/components/providers/ThemeProvider'

export function ThemeToggle() {
  try {
    const { theme, toggleTheme } = useTheme()

    return (
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={toggleTheme}
        className="h-9 w-9 px-0 text-white/90 hover:text-white hover:bg-white/10 transition-colors"
        title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      >
        <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        <span className="sr-only">Toggle theme</span>
      </Button>
    )
  } catch (error) {
    // Fallback if ThemeProvider is not available
    console.warn('ThemeToggle: ThemeProvider not found, using fallback')
    return (
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={() => {
          // Simple fallback theme toggle
          const html = document.documentElement
          const currentTheme = html.classList.contains('dark') ? 'dark' : 'light'
          const newTheme = currentTheme === 'light' ? 'dark' : 'light'
          html.classList.remove('light', 'dark')
          html.classList.add(newTheme)
          localStorage.setItem('ai-diagram-maker-theme', newTheme)
        }}
        className="h-9 w-9 px-0 text-white/90 hover:text-white hover:bg-white/10 transition-colors"
        title="Toggle theme"
      >
        <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        <span className="sr-only">Toggle theme</span>
      </Button>
    )
  }
}
