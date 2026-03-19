import { config } from '@/lib/config';
import type { StorageProvider } from './types';

function createStorageProvider(): StorageProvider {
  const provider = config.imageStorage.provider;
  switch (provider) {
    case 'vercel-blob': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { VercelBlobStorageProvider } = require('./providers/vercel-blob');
      return new VercelBlobStorageProvider();
    }
    case 'cloudflare-r2': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { CloudflareR2StorageProvider } = require('./providers/cloudflare-r2');
      return new CloudflareR2StorageProvider();
    }
    case 'local':
    default: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { LocalStorageProvider } = require('./providers/local');
      return new LocalStorageProvider();
    }
  }
}

export const storage = createStorageProvider();
export type { StorageProvider, UploadOptions, UploadResult } from './types';
