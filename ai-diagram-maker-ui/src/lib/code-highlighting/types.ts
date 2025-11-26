export interface LineRange {
    startLine: number;
    endLine: number;
}

export interface CharacterRange {
    start: number;
    end: number;
}

export interface ParentBlock {
    start: number;
    end: number;
}

export interface BraceCount {
    open: number;
    close: number;
}
