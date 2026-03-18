import { put, del } from '@vercel/blob';
import { StorageProvider, UploadOptions, UploadResult } from '../types';

export class VercelBlobStorageProvider implements StorageProvider {
  async upload(key: string, data: Blob | Buffer, options?: UploadOptions): Promise<UploadResult> {
    const { url } = await put(key, data, {
      access: 'public',
      allowOverwrite: true,
      contentType: options?.contentType ?? 'image/png',
      cacheControlMaxAge: options?.cacheMaxAge ?? 31536000,
    });
    return { url };
  }

  async delete(key: string): Promise<void> {
    await del(key);
  }
}
