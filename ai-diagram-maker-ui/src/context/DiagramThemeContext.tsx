"use client";

import React, { createContext, useContext } from 'react';
import type { ColorThemePalette } from '@/config/color-themes';
import { DEFAULT_THEME } from '@/config/color-themes';

const DiagramThemeContext = createContext<ColorThemePalette>(DEFAULT_THEME.light);

export function DiagramThemeProvider({
  palette,
  children,
}: {
  palette: ColorThemePalette;
  children: React.ReactNode;
}) {
  return (
    <DiagramThemeContext.Provider value={palette}>
      {children}
    </DiagramThemeContext.Provider>
  );
}

export function useDiagramThemePalette(): ColorThemePalette {
  return useContext(DiagramThemeContext);
}
