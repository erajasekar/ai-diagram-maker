"use client";

import { Moon, Sun, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface ImprovedThemeToggleProps {
  className?: string;
  variant?: 'default' | 'header' | 'sidebar';
}

export function ImprovedThemeToggle({ className, variant = 'default' }: ImprovedThemeToggleProps) {
  const [currentTheme, setCurrentTheme] = useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = useState(false);

  // Initialize theme from localStorage on client side
  useEffect(() => {
    setMounted(true);
    const storedTheme = localStorage.getItem('ai-diagram-maker-theme') as 'light' | 'dark' | null;
    const initialTheme = storedTheme || 'light';
    setCurrentTheme(initialTheme);
  }, []);

  const handleThemeToggle = () => {
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    const html = document.documentElement;
    html.classList.remove('light', 'dark');
    html.classList.add(newTheme);
    localStorage.setItem('ai-diagram-maker-theme', newTheme);
    setCurrentTheme(newTheme);
  };

  // Don't render until mounted to prevent hydration mismatch
  if (!mounted) {
    return (
      <Button 
        variant="ghost" 
        size="sm" 
        className={cn(
          "h-9 w-9 px-0 transition-all duration-200 opacity-50",
          variant === 'header' && "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/10",
          variant === 'sidebar' && "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/20",
          variant === 'default' && "text-muted-foreground hover:text-foreground hover:bg-accent",
          className
        )}
        disabled
      >
        <Palette className="h-4 w-4" />
        <span className="sr-only">Loading theme toggle</span>
      </Button>
    );
  }

  return (
    <Button 
      variant="ghost" 
      size="sm" 
      onClick={handleThemeToggle}
      className={cn(
        "h-9 w-9 px-0 transition-all duration-200 hover:scale-105 relative group",
        variant === 'header' && "text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent/10 hover:shadow-sm",
        variant === 'sidebar' && "text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent/20",
        variant === 'default' && "text-muted-foreground hover:text-foreground hover:bg-accent",
        className
      )}
      title={`Switch to ${currentTheme === 'light' ? 'dark' : 'light'} mode`}
    >
      {/* Light mode icon */}
      <Sun className={cn(
        "h-4 w-4 transition-all duration-300 absolute",
        currentTheme === 'light' ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-0 opacity-0"
      )} />
      
      {/* Dark mode icon */}
      <Moon className={cn(
        "h-4 w-4 transition-all duration-300 absolute",
        currentTheme === 'dark' ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
      )} />

      {/* Subtle background effect */}
      <div className="absolute inset-0 rounded-md bg-gradient-to-r from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
      
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}
