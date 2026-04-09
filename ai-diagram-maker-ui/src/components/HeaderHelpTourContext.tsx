"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type StartTourFn = () => void;

type HeaderHelpTourContextValue = {
  onStartProductTour: StartTourFn | undefined;
  setOnStartProductTour: (fn: StartTourFn | undefined) => void;
};

export const HeaderHelpTourContext =
  createContext<HeaderHelpTourContextValue | null>(null);

export function HeaderHelpTourProvider({ children }: { children: ReactNode }) {
  const [onStartProductTour, setOnStartProductTourState] = useState<
    StartTourFn | undefined
  >();

  const setOnStartProductTour = useCallback((fn: StartTourFn | undefined) => {
    setOnStartProductTourState(fn);
  }, []);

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
    throw new Error("useHeaderHelpTour must be used within HeaderHelpTourProvider");
  }
  return ctx;
}
