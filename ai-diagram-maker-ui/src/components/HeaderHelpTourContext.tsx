"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type {
  HeaderHelpTourContextValue,
  HeaderHelpTourProviderProps,
  StartProductTourFn,
} from "@/components/HeaderHelpTourContext.types";

export const HeaderHelpTourContext =
  createContext<HeaderHelpTourContextValue | null>(null);

export function HeaderHelpTourProvider({
  children,
}: HeaderHelpTourProviderProps) {
  const [onStartProductTour, setOnStartProductTourState] = useState<
    StartProductTourFn | undefined
  >();

  const setOnStartProductTour = useCallback(
    (fn: StartProductTourFn | undefined) => {
      setOnStartProductTourState(fn);
    },
    []
  );

  const value = useMemo(
    () => ({ onStartProductTour, setOnStartProductTour }),
    [onStartProductTour, setOnStartProductTour]
  );

  return (
    <HeaderHelpTourContext.Provider value={value}>
      {children}
    </HeaderHelpTourContext.Provider>
  );
}

export function useHeaderHelpTour() {
  const ctx = useContext(HeaderHelpTourContext);
  if (!ctx) {
    throw new Error(
      "useHeaderHelpTour must be used within HeaderHelpTourProvider"
    );
  }
  return ctx;
}
