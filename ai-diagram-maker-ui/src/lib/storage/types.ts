/**
 * Storage abstraction for published diagram PNGs.
 * Implementations: local (dev), vercel-blob (prod), cloudflare-r2 (future).
 *
 * @see docs/FEATURE-diagram-publishing-public-png.md
 */

export interface UploadOptions {
  contentType?: string;
  cacheMaxAge?: number;
}

export interface UploadResult {
  url: string;
}

export interface StorageProvider {
  upload(key: string, data: Blob | Buffer, options?: UploadOptions): Promise<UploadResult>;
  delete(key: string): Promise<void>;
}
