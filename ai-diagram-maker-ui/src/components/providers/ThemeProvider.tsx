'use client'

import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

interface ThemeProviderContext {
  theme: Theme
  toggleTheme: () => void
}

const ThemeProviderContext = createContext<ThemeProviderContext | undefined>(undefined)

export function useTheme() {
  const context = useContext(ThemeProviderContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

interface ThemeProviderProps {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

export function ThemeProvider({
  children,
  defaultTheme = 'light',
  storageKey = 'theme',
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(defaultTheme)
  const [mounted, setMounted] = useState(false)

  // Handle mounting and initial theme setup
  useEffect(() => {
    setMounted(true)
    
    // Get initial theme from localStorage or use default
    const storedTheme = localStorage.getItem(storageKey) as Theme | null
    const initialTheme = storedTheme || defaultTheme
    
    setThemeState(initialTheme)
    applyTheme(initialTheme)
  }, [storageKey, defaultTheme])

  const applyTheme = (themeToApply: Theme) => {
    console.log('RAJA: applyTheme called with:', themeToApply);
    const root = window.document.documentElement
    
    // Remove existing theme classes
    root.classList.remove('light', 'dark')
    root.classList.add(themeToApply)
    console.log('RAJA: Theme applied to DOM, classList:', root.classList.toString());
  }

  useEffect(() => {
    console.log('RAJA: Theme useEffect in provider - mounted:', mounted, 'theme:', theme);
    if (!mounted) return
    applyTheme(theme)
  }, [theme, mounted])

  const toggleTheme = () => {
    console.log('RAJA: toggleTheme called, mounted:', mounted, 'current theme:', theme);
    if (!mounted) return
    const newTheme = theme === 'light' ? 'dark' : 'light'
    console.log('RAJA: Setting new theme to:', newTheme);
    localStorage.setItem(storageKey, newTheme)
    setThemeState(newTheme)
  }

  const value = {
    theme,
    toggleTheme,
  }

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return <div className="theme-loading">{children}</div>
  }

  return (
    <ThemeProviderContext.Provider value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}
