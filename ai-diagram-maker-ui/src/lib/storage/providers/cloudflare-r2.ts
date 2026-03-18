import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { StorageProvider, UploadOptions, UploadResult } from '../types';

export class CloudflareR2StorageProvider implements StorageProvider {
  private client: S3Client;
  private bucket: string;
  private publicUrl: string;

  constructor() {
    const accountId = process.env.R2_ACCOUNT_ID;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    if (!accountId || !accessKeyId || !secretAccessKey) {
      throw new Error('R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY are required for Cloudflare R2');
    }
    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    });
    this.bucket = process.env.R2_BUCKET_NAME ?? 'aidiagrammaker-diagrams';
    this.publicUrl = process.env.R2_PUBLIC_URL ?? '';
  }

  async upload(key: string, data: Blob | Buffer, options?: UploadOptions): Promise<UploadResult> {
    const buffer = data instanceof Blob ? Buffer.from(await data.arrayBuffer()) : data;
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: options?.contentType ?? 'image/png',
        CacheControl: `public, max-age=${options?.cacheMaxAge ?? 31536000}`,
      })
    );
    return { url: `${this.publicUrl}/${key}` };
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
