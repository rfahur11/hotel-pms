import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import type { NextRequest } from 'next/server';
import { ValidationError } from '@/lib/errors';
import {
  isNeonObjectStorageConfigured,
  putNeonObject,
} from '@/lib/neon-services';

export const HOTEL_UPLOADS_STORE = 'hotel-uploads';

export const ALLOWED_IMAGE_MIME_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export type UploadFolder = 'rooms' | 'social';

export function isNetlifyBlobRuntime(): boolean {
  return Boolean(
    process.env.NETLIFY === 'true' ||
      process.env.NETLIFY_BLOBS_CONTEXT ||
      process.env.SITE_ID
  );
}

/**
 * Validates and persists an uploaded image file.
 * Uses Netlify Blobs in Netlify serverless runtime and local public/uploads in local dev.
 */
export async function handleImageUpload(
  request: NextRequest,
  folder: UploadFolder
): Promise<{ url: string }> {
  const formData = await request.formData();
  const file = formData.get('file');

  if (!(file instanceof File)) {
    throw new ValidationError('Missing image file in form data.');
  }

  const ext = ALLOWED_IMAGE_MIME_TYPES[file.type];
  if (!ext) {
    throw new ValidationError(
      'Unsupported image format. Allowed formats: JPEG, PNG, WebP.'
    );
  }

  if (file.size === 0 || file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new ValidationError(
      'Image file size must be between 1 byte and 5 MB.'
    );
  }

  const filename = `${randomUUID()}.${ext}`;
  const key = `${folder}/${filename}`;
  const arrayBuffer = await file.arrayBuffer();

  if (isNetlifyBlobRuntime()) {
    const store = getStore(HOTEL_UPLOADS_STORE);
    await store.set(key, arrayBuffer, {
      metadata: { contentType: file.type },
    });
    return { url: `/api/uploads/${key}` };
  }

  if (isNeonObjectStorageConfigured()) {
    await putNeonObject(key, Buffer.from(arrayBuffer), file.type);
    return { url: `/api/uploads/${key}` };
  }

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder);
  await mkdir(uploadDir, { recursive: true });
  const filePath = path.join(uploadDir, filename);
  await writeFile(filePath, Buffer.from(arrayBuffer));

  return { url: `/uploads/${key}` };
}
