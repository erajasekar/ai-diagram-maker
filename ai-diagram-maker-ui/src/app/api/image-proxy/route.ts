import { NextResponse } from 'next/server';

import {
    buildAllowedHosts,
    IMAGE_PROXY_CACHE_CONTROL,
    IMAGE_PROXY_MAX_BYTES,
    IMAGE_PROXY_USER_AGENT,
    parseAndValidateTargetUrl,
} from '@/lib/server/image-proxy-utils';

// Next.js requires this to be statically analyzable at build time.
// https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config
export const runtime = 'nodejs';

function jsonError(body: unknown, status: number) {
    return NextResponse.json(body, { status });
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const urlParam = searchParams.get('url');

    const validated = parseAndValidateTargetUrl(urlParam);
    if (!validated.ok) {
        return jsonError(validated.body, validated.status);
    }

    const targetUrl = validated.url;
    const allowedHosts = buildAllowedHosts(process.env);
    if (!allowedHosts.has(targetUrl.hostname)) {
        return jsonError({ error: 'Host not allowed', host: targetUrl.hostname }, 403);
    }

    const upstream = await fetch(targetUrl.toString(), {
        // Avoid forwarding credentials (prevents SSRF + cookie leakage)
        redirect: 'follow',
        cache: 'force-cache',
        headers: {
            // Some CDNs behave better with an explicit UA
            'user-agent': IMAGE_PROXY_USER_AGENT,
            accept: 'image/*,application/octet-stream,*/*',
        },
    });

    if (!upstream.ok) {
        return jsonError({ error: `Upstream fetch failed: ${upstream.status} ${upstream.statusText}` }, 502);
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    const contentLength = Number(upstream.headers.get('content-length') || 0);

    // Hard limit to avoid abusing this endpoint (icons should be small).
    if (contentLength && contentLength > IMAGE_PROXY_MAX_BYTES) {
        return jsonError({ error: 'Image too large' }, 413);
    }

    const data = await upstream.arrayBuffer();
    if (data.byteLength > IMAGE_PROXY_MAX_BYTES) {
        return jsonError({ error: 'Image too large' }, 413);
    }

    return new NextResponse(data, {
        status: 200,
        headers: {
            'content-type': contentType,
            // Cache aggressively; icons are immutable by URL in practice
            'cache-control': IMAGE_PROXY_CACHE_CONTROL,
        },
    });
}
