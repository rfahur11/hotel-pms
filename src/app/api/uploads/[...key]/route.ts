import { getStore } from '@netlify/blobs';
import { NextResponse, type NextRequest } from 'next/server';
import { handleApiError } from '@/lib/http';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  HOTEL_UPLOADS_STORE,
  isNetlifyBlobRuntime,
} from '@/lib/uploads';
import {
  getNeonObject,
  isNeonObjectStorageConfigured,
} from '@/lib/neon-services';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  try {
    const { key: segments } = await context.params;
    const blobKey = segments.join('/');

    if (!blobKey || blobKey.includes('..')) {
      return NextResponse.json({ message: 'Invalid asset key.' }, { status: 400 });
    }

    if (!isNetlifyBlobRuntime() && isNeonObjectStorageConfigured()) {
      const obj = await getNeonObject(blobKey);
      if (!obj) {
        return NextResponse.json({ message: 'Asset not found.' }, { status: 404 });
      }
      const contentType =
        obj.contentType in ALLOWED_IMAGE_MIME_TYPES
          ? obj.contentType
          : 'application/octet-stream';
      return new NextResponse(Buffer.from(obj.data), {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const store = getStore(HOTEL_UPLOADS_STORE);
    const entry = await store.getWithMetadata(blobKey, { type: 'arrayBuffer' });

    if (entry === null) {
      return NextResponse.json({ message: 'Asset not found.' }, { status: 404 });
    }

    const rawType =
      typeof entry.metadata?.contentType === 'string'
        ? entry.metadata.contentType
        : 'application/octet-stream';
    const contentType =
      rawType in ALLOWED_IMAGE_MIME_TYPES ? rawType : 'application/octet-stream';

    return new NextResponse(entry.data, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
