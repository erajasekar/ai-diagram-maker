import pako from 'pako';

type MermaidLiveState = {
    code: string;
    mermaid?: { theme?: string };
    autoSync?: boolean;
    updateDiagram?: boolean;
};

function bytesToBase64(bytes: Uint8Array): string {
    // Node-safe + browser-safe base64.
    // Prefer Buffer in Node to avoid relying on `btoa`.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const maybeBuffer = (globalThis as any).Buffer as typeof Buffer | undefined;
    if (maybeBuffer) {
        return maybeBuffer.from(bytes).toString('base64');
    }

    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }

    // In browsers, btoa exists.
    return btoa(binary);
}

function base64ToBase64Url(base64: string): string {
    return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function toMermaidLiveEditUrl(code: string, theme: string = 'default'): string {
    const state: MermaidLiveState = {
        code,
        mermaid: { theme },
        autoSync: true,
        updateDiagram: true,
    };

    const json = JSON.stringify(state);
    const utf8 = new TextEncoder().encode(json);
    const compressed = pako.deflate(utf8, { level: 9 });
    const base64 = bytesToBase64(compressed);
    const base64Url = base64ToBase64Url(base64);

    return `https://mermaid.live/edit#pako:${base64Url}`;
}
