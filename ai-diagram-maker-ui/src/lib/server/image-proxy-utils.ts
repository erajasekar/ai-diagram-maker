export const IMAGE_PROXY_RUNTIME = 'nodejs' as const;

export const DEFAULT_IMAGE_PROXY_ALLOWED_HOSTS = [
    'icons.terrastruct.com',
    'icons.aidiagrammaker.com',
    'localhost',
    '127.0.0.1',
] as const;

export const IMAGE_PROXY_MAX_BYTES = 2 * 1024 * 1024;
export const IMAGE_PROXY_USER_AGENT = 'ai-diagram-maker/1.0 (image-proxy)';
export const IMAGE_PROXY_CACHE_CONTROL = 'public, max-age=31536000, immutable';

export function isHttpUrl(url: URL): boolean {
    return url.protocol === 'http:' || url.protocol === 'https:';
}

export function tryAddHostFromEnv(value: string | undefined, hosts: Set<string>): void {
    if (!value) return;
    try {
        const u = new URL(value);
        if (u.hostname) hosts.add(u.hostname);
    } catch {
        // ignore
    }
}

export function buildAllowedHosts(env: Record<string, string | undefined>): Set<string> {
    const allowedHosts = new Set<string>(DEFAULT_IMAGE_PROXY_ALLOWED_HOSTS);
    tryAddHostFromEnv(env.ICON_SEARCH_SERVER_URL, allowedHosts);
    tryAddHostFromEnv(env.NEXT_PUBLIC_ICON_SEARCH_SERVER_URL, allowedHosts);
    return allowedHosts;
}

export type UrlValidationResult =
    | { ok: true; url: URL }
    | { ok: false; status: number; body: { error: string; host?: string } };

export function parseAndValidateTargetUrl(urlParam: string | null): UrlValidationResult {
    if (!urlParam) {
        return { ok: false, status: 400, body: { error: 'Missing url parameter' } };
    }

    let targetUrl: URL;
    try {
        targetUrl = new URL(urlParam);
    } catch {
        return { ok: false, status: 400, body: { error: 'Invalid url parameter' } };
    }

    if (!isHttpUrl(targetUrl)) {
        return { ok: false, status: 400, body: { error: 'Only http/https URLs are allowed' } };
    }

    return { ok: true, url: targetUrl };
}
