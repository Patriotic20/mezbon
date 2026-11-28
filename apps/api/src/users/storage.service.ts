import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Injectable } from '@nestjs/common';
import { badRequest } from '../common/errors.js';
import { AppConfig } from '../config.js';

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const UPLOADS_PREFIX = '/uploads/';

/** Recognises an image by its first bytes; the client's Content-Type is not trusted. */
function imageExtension(data: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (data.length < 12) return null;
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'jpg';
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

/** Stores uploaded photos on the local disk. Replace with S3 for production. */
@Injectable()
export class StorageService {
  readonly dir: string;

  constructor(config: AppConfig) {
    this.dir = resolve(config.uploadDir);
  }

  /** Saves the image and returns the URL path it is served at. */
  async saveImage(data: Buffer): Promise<string> {
    const ext = imageExtension(data);
    if (!ext) throw badRequest('UNSUPPORTED_IMAGE');
    if (data.length > MAX_PHOTO_BYTES) throw badRequest('IMAGE_TOO_LARGE');

    const name = `${randomUUID()}.${ext}`;
    await mkdir(this.dir, { recursive: true });
    await writeFile(join(this.dir, name), data);
    return `${UPLOADS_PREFIX}${name}`;
  }
}
