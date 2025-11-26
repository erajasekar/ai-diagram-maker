export interface ClickContext {
    isTextClick: boolean;
    isClickingOnEdge: boolean;
    isClickingOnShape: boolean;
    textContent: string | null;
}

export interface DomWalkResult {
    foundIds: string[];
    parentIds: string[];
    textContent: string | null;
    isClickingOnEdge: boolean;
    isClickingOnShape: boolean;
}

export interface ElementSelectionResult {
    id: string | null;
    textContent: string | null;
    isTextClick: boolean;
}

export interface EdgeSearchResult {
    ids: string[];
    textContent: string | null;
}

export interface EdgeCandidate {
    element: HTMLElement;
    ids: string[];
    distance: number;
}
