import fs from 'node:fs/promises';
import path from 'node:path';
import { StorageProvider, UploadOptions, UploadResult } from '../types';

const UPLOAD_DIR = path.join(process.cwd(), 'public', '_uploads');

export class LocalStorageProvider implements StorageProvider {
  async upload(key: string, data: Blob | Buffer, _options?: UploadOptions): Promise<UploadResult> {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const buffer = data instanceof Blob ? Buffer.from(await data.arrayBuffer()) : data;
    const safeKey = key.replace(/\//g, '_');
    const filePath = path.join(UPLOAD_DIR, safeKey);
    await fs.writeFile(filePath, buffer);
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return { url: `${baseUrl}/_uploads/${safeKey}` };
  }

  async delete(key: string): Promise<void> {
    const safeKey = key.replace(/\//g, '_');
    const filePath = path.join(UPLOAD_DIR, safeKey);
    await fs.unlink(filePath).catch(() => {});
  }
}
