import type { ReactNode } from "react";

export type StartProductTourFn = () => void;

export interface HeaderHelpTourContextValue {
  onStartProductTour: StartProductTourFn | undefined;
  setOnStartProductTour: (fn: StartProductTourFn | undefined) => void;
}

export interface HeaderHelpTourProviderProps {
  children: ReactNode;
}
