const XLINK_NS = 'http://www.w3.org/1999/xlink';

function getSvgImageHref(imageEl: SVGImageElement): string | null {
    return (
        imageEl.getAttribute('href') ||
        imageEl.getAttribute('xlink:href') ||
        imageEl.getAttributeNS(XLINK_NS, 'href')
    );
}

function setSvgImageHref(imageEl: SVGImageElement, href: string): void {
    imageEl.setAttribute('href', href);
    imageEl.setAttributeNS(XLINK_NS, 'xlink:href', href);
    imageEl.removeAttribute('xlink:href');
}

function blobToDataUrl(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read blob as data URL'));
        reader.readAsDataURL(blob);
    });
}

async function fetchImageAsDataUrl(url: string): Promise<string> {
    const response = await fetch(url, {
        cache: 'force-cache',
        credentials: 'omit',
    });

    if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
    }

    const blob = await response.blob();
    return blobToDataUrl(blob);
}

export interface InlineSvgImagesOptions {
    proxyEndpoint?: string;
}

/**
 * Inlines external SVG <image> hrefs as data URIs so that SVG->canvas
 * rasterization doesn't drop icons due to CORS or loading timing.
 */
export async function inlineExternalImagesInSvg(
    svgElement: SVGSVGElement,
    options: InlineSvgImagesOptions = {}
): Promise<void> {
    const { proxyEndpoint = '/api/image-proxy' } = options;

    const imageElements = Array.from(svgElement.querySelectorAll('image')) as SVGImageElement[];
    if (imageElements.length === 0) return;

    const cache = new Map<string, Promise<string>>();

    await Promise.all(
        imageElements.map(async (imageEl) => {
            const href = getSvgImageHref(imageEl);
            if (!href || href.startsWith('data:') || href.startsWith('blob:')) return;

            let absoluteUrl: string;
            try {
                absoluteUrl = new URL(href, window.location.href).toString();
            } catch {
                return;
            }

            const cached = cache.get(absoluteUrl);
            const promise =
                cached ??
                (async () => {
                    try {
                        return await fetchImageAsDataUrl(absoluteUrl);
                    } catch {
                        const proxyUrl = `${proxyEndpoint}?url=${encodeURIComponent(absoluteUrl)}`;
                        return fetchImageAsDataUrl(proxyUrl);
                    }
                })();

            if (!cached) {
                cache.set(absoluteUrl, promise);
            }

            try {
                const dataUrl = await promise;
                setSvgImageHref(imageEl, dataUrl);
            } catch {
                // If we can't inline, leave the original href
            }
        })
    );
}
