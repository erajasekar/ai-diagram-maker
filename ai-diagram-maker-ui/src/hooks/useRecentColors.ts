"use client";

import { useState, useCallback } from 'react';

const STORAGE_KEY = 'recentPickerColors';
const MAX_RECENT = 5;

function loadRecentColors(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function saveRecentColors(colors: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(colors));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Tracks the last N custom colors the user has selected.
 * Persisted in localStorage so it survives page reloads.
 */
export function useRecentColors() {
  const [recentColors, setRecentColors] = useState<string[]>(loadRecentColors);

  const addRecentColor = useCallback((color: string) => {
    const normalized = color.toUpperCase();
    setRecentColors((prev) => {
      const filtered = prev.filter((c) => c.toUpperCase() !== normalized);
      const updated = [normalized, ...filtered].slice(0, MAX_RECENT);
      saveRecentColors(updated);
      return updated;
    });
  }, []);

  return { recentColors, addRecentColor };
}
