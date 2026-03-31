import { extractTitleFromD2Code } from '@/lib/d2-parser';

export function extractErdTitleComment(d2Code: string): string | null {
    const primary = extractTitleFromD2Code(d2Code);
    const lines = d2Code.split('\n');
    const titleLine = lines.findIndex((l) => l.trim().startsWith('title:'));
    if (titleLine < 0) return primary;

    let depth = 0;
    let inMd = false;
    let subtitle: string | null = null;

    for (let i = titleLine; i < lines.length; i++) {
        const line = lines[i];
        const t = line.trim();

        if (i === titleLine) {
            depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
            continue;
        }

        if (inMd) {
            if (t === '|') inMd = false;
            else {
                const m = line.match(/\*([^*]+)\*/);
                if (m) subtitle = m[1].replace(/\s+/g, ' ').trim();
            }
        } else if (/\blabel:\s*\|\s*md\b/.test(line)) {
            inMd = true;
        }

        depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
        if (depth <= 0) break;
    }

    if (primary && subtitle) return `${primary} — ${subtitle}`;
    return primary;
}
