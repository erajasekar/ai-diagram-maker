export function stripOuterQuotes(s: string): string {
    const t = s.trim();
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
    return t;
}

export function normalizeLabel(s: string): string {
    return stripOuterQuotes(s).replace(/\r?\n/g, '\\n');
}
