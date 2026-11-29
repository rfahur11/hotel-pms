import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);

    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      throw new ValidationError('Missing image file in form data.');
    }

    const ext = ALLOWED_MIME_TYPES[file.type];
    if (!ext) {
      throw new ValidationError(
        'Unsupported image format. Allowed formats: JPEG, PNG, WebP.',
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
      throw new ValidationError('Image file size must be between 1 byte and 5 MB.');
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'social');
    await mkdir(uploadDir, { recursive: true });

    const filename = `${randomUUID()}.${ext}`;
    const filePath = path.join(uploadDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    return NextResponse.json(
      { url: `/uploads/social/${filename}` },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err);
  }
}
