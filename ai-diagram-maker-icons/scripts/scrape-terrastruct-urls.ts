#!/usr/bin/env tsx

import { promises as fs } from "fs";

const TERRASTRUCT_BASE_URL = "https://icons.terrastruct.com";
const DEFAULT_OUTPUT_PATH = "data/terrastruct-icon-urls.txt";

function toAbsoluteUrl(maybeUrl: string): string {
    if (maybeUrl.startsWith("http://") || maybeUrl.startsWith("https://")) {
        return maybeUrl;
    }

    if (maybeUrl.startsWith("//")) {
        return `https:${maybeUrl}`;
    }

    if (maybeUrl.startsWith("/")) {
        return `${TERRASTRUCT_BASE_URL}${maybeUrl}`;
    }

    return `${TERRASTRUCT_BASE_URL}/${maybeUrl}`;
}

function uniqueSorted(values: Iterable<string>): string[] {
    return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

function isValidTerrastructSvgUrl(url: string): boolean {
    if (!url) return false;
    if (url.startsWith("data:")) return false;
    if (url.includes("svg+xml,")) return false;

    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return false;
    }

    if (parsed.origin !== TERRASTRUCT_BASE_URL) return false;
    if (!parsed.pathname.toLowerCase().endsWith(".svg")) return false;
    if (parsed.pathname.toLowerCase().includes("svg+xml")) return false;

    return true;
}

function extractSvgUrlsFromText(text: string): string[] {
    const urls = new Set<string>();

    const patterns = [
        /https?:\/\/icons\.terrastruct\.com\/[^\s"'<>\\]+?\.svg/gi,
        /\/[^\s"'<>\\]+?\.svg/gi,
    ];

    for (const pattern of patterns) {
        for (const match of text.matchAll(pattern)) {
            const raw = match[0];
            const abs = toAbsoluteUrl(raw);
            if (isValidTerrastructSvgUrl(abs)) {
                urls.add(abs);
            }
        }
    }

    return uniqueSorted(urls);
}

function extractScriptSrcUrlsFromHtml(html: string): string[] {
    const urls = new Set<string>();

    const scriptSrcPattern = /<script[^>]+src=["']([^"']+)["'][^>]*>/gi;
    for (const match of html.matchAll(scriptSrcPattern)) {
        const src = match[1];
        if (!src) continue;
        urls.add(toAbsoluteUrl(src));
    }

    return uniqueSorted(urls);
}

function extractJsonUrlsFromText(text: string): string[] {
    const urls = new Set<string>();

    const patterns = [
        /https?:\/\/icons\.terrastruct\.com\/[^\s"'<>\\]+?\.json/gi,
        /\/[^\s"'<>\\]+?\.json/gi,
    ];

    for (const pattern of patterns) {
        for (const match of text.matchAll(pattern)) {
            const raw = match[0];
            const abs = toAbsoluteUrl(raw);
            try {
                const parsed = new URL(abs);
                if (parsed.origin === TERRASTRUCT_BASE_URL && parsed.pathname.toLowerCase().endsWith(".json")) {
                    urls.add(abs);
                }
            } catch {
                // ignore
            }
        }
    }

    return uniqueSorted(urls);
}

function extractStringsRecursively(value: unknown): string[] {
    const out: string[] = [];

    if (typeof value === "string") {
        out.push(value);
        return out;
    }

    if (Array.isArray(value)) {
        for (const item of value) {
            out.push(...extractStringsRecursively(item));
        }
        return out;
    }

    if (value && typeof value === "object") {
        for (const v of Object.values(value as Record<string, unknown>)) {
            out.push(...extractStringsRecursively(v));
        }
        return out;
    }

    return out;
}

async function fetchText(url: string): Promise<string> {
    const response = await fetch(url, {
        headers: {
            "user-agent": "ai-diagram-maker-icons-scraper/1.0",
            accept: "text/html,application/javascript,application/json;q=0.9,*/*;q=0.8",
        },
    });

    if (!response.ok) {
        throw new Error(`Request failed: ${url} (${response.status})`);
    }

    return await response.text();
}

async function fetchJson(url: string): Promise<unknown> {
    const response = await fetch(url, {
        headers: {
            "user-agent": "ai-diagram-maker-icons-scraper/1.0",
            accept: "application/json,text/plain;q=0.9,*/*;q=0.8",
        },
    });

    if (!response.ok) {
        throw new Error(`Request failed: ${url} (${response.status})`);
    }

    const contentType = response.headers.get("content-type") || "";
    const bodyText = await response.text();

    if (!contentType.toLowerCase().includes("json")) {
        // Some servers return JSON as text/plain.
        try {
            return JSON.parse(bodyText);
        } catch {
            throw new Error(`Non-JSON response from ${url} (content-type: ${contentType})`);
        }
    }

    return JSON.parse(bodyText);
}

async function tryFetchIconUrlsFromJsonEndpoint(url: string): Promise<string[]> {
    let json: unknown;
    try {
        json = await fetchJson(url);
    } catch {
        return [];
    }

    if (
        json &&
        typeof json === "object" &&
        "icons" in (json as Record<string, unknown>) &&
        Array.isArray((json as Record<string, unknown>).icons)
    ) {
        const icons = (json as { icons: unknown[] }).icons;

        const urls = icons
            .filter((v): v is string => typeof v === "string")
            .map((iconPath) => iconPath.trim())
            .filter(Boolean)
            .map((iconPath) => `${TERRASTRUCT_BASE_URL}/${encodeURIComponent(iconPath)}`)
            .filter((u) => isValidTerrastructSvgUrl(u));

        return uniqueSorted(urls);
    }

    const strings = extractStringsRecursively(json).map((s) => s.trim()).filter(Boolean);
    const svgCandidates = new Set<string>();

    for (const s of strings) {
        for (const svg of extractSvgUrlsFromText(s)) {
            svgCandidates.add(svg);
        }
    }

    return uniqueSorted(svgCandidates);
}

async function discoverAndScrapeViaJsonManifests(html: string, scriptUrls: string[]): Promise<string[]> {
    const candidateJsonUrls = new Set<string>();

    for (const u of extractJsonUrlsFromText(html)) {
        candidateJsonUrls.add(u);
    }

    const wellKnownCandidates = [
        `${TERRASTRUCT_BASE_URL}/icons.json`,
        `${TERRASTRUCT_BASE_URL}/icon-manifest.json`,
        `${TERRASTRUCT_BASE_URL}/manifest.json`,
        `${TERRASTRUCT_BASE_URL}/assets/manifest.json`,
        `${TERRASTRUCT_BASE_URL}/index.json`,
        `${TERRASTRUCT_BASE_URL}/api/icons`,
        `${TERRASTRUCT_BASE_URL}/api/icons.json`,
        `${TERRASTRUCT_BASE_URL}/api/index.json`,
        `${TERRASTRUCT_BASE_URL}/data/icons.json`,
        `${TERRASTRUCT_BASE_URL}/data/index.json`,
    ];

    for (const u of wellKnownCandidates) {
        candidateJsonUrls.add(u);
    }

    for (let i = 0; i < scriptUrls.length; i++) {
        const scriptUrl = scriptUrls[i];
        try {
            const scriptText = await fetchText(scriptUrl);
            for (const jsonUrl of extractJsonUrlsFromText(scriptText)) {
                candidateJsonUrls.add(jsonUrl);
            }
        } catch {
            // ignore
        }
    }

    const results = new Set<string>();

    const uniqueCandidates = uniqueSorted(candidateJsonUrls);
    for (let i = 0; i < uniqueCandidates.length; i++) {
        const jsonUrl = uniqueCandidates[i];

        process.stdout.write(`  Probing JSON ${i + 1}/${uniqueCandidates.length}: ${jsonUrl}...`);
        const urls = await tryFetchIconUrlsFromJsonEndpoint(jsonUrl);
        if (urls.length > 0) {
            process.stdout.write(` ✓ (${urls.length})\n`);
            for (const u of urls) results.add(u);
        } else {
            process.stdout.write(" ✗\n");
        }
    }

    return uniqueSorted(results);
}

async function scrapeTerrastructSvgUrls(): Promise<string[]> {
    const html = await fetchText(`${TERRASTRUCT_BASE_URL}/`);

    const collected = new Set<string>();

    for (const url of extractSvgUrlsFromText(html)) {
        collected.add(url);
    }

    const scriptUrls = extractScriptSrcUrlsFromHtml(html).filter((u) => u.endsWith(".js"));

    const jsonManifestUrls = await discoverAndScrapeViaJsonManifests(html, scriptUrls);
    for (const url of jsonManifestUrls) {
        collected.add(url);
    }

    for (let i = 0; i < scriptUrls.length; i++) {
        const scriptUrl = scriptUrls[i];

        process.stdout.write(`  Fetching bundle ${i + 1}/${scriptUrls.length}: ${scriptUrl}...`);

        try {
            const scriptText = await fetchText(scriptUrl);
            for (const url of extractSvgUrlsFromText(scriptText)) {
                collected.add(url);
            }
            process.stdout.write(" ✓\n");
        } catch (error) {
            process.stdout.write(" ⚠️\n");
            console.warn(`Failed to fetch ${scriptUrl}:`, error);
        }
    }

    return uniqueSorted(collected);
}

async function saveUrls(urls: string[], outputPath: string) {
    await fs.mkdir("data", { recursive: true });

    const content = `${urls.join("\n")}\n`;
    await fs.writeFile(outputPath, content, "utf-8");
}

async function main() {
    const outputPath = process.argv[2] || DEFAULT_OUTPUT_PATH;

    console.log("🕵️ Scraping Terrastruct icon URLs...");
    console.log(`   Base URL: ${TERRASTRUCT_BASE_URL}`);
    console.log(`   Output:   ${outputPath}\n`);

    const urls = await scrapeTerrastructSvgUrls();

    if (urls.length === 0) {
        console.error("\n❌ No .svg URLs found.");
        console.error("   The website might have changed or is blocking non-browser requests.");
        console.error("   In that case, use a browser automation scraper (Playwright/Selenium).\n");
        process.exit(1);
    }

    await saveUrls(urls, outputPath);

    console.log(`\n✅ Saved ${urls.length} SVG URLs to ${outputPath}`);
}

if (require.main === module) {
    main().catch((error) => {
        console.error("\n❌ Scrape failed:", error);
        process.exit(1);
    });
}
