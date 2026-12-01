import { describe, it, expect, afterEach, vi } from 'vitest';
import type { NextRequest } from 'next/server';

const { setMock } = vi.hoisted(() => ({
  setMock: vi.fn().mockResolvedValue({ modified: true, etag: 'abc' }),
}));

vi.mock('@netlify/blobs', () => ({
  getStore: vi.fn(() => ({ set: setMock })),
}));

import { isNetlifyBlobRuntime, handleImageUpload } from '@/lib/uploads';

describe('Upload Storage Helper (Local & Netlify Blobs)', () => {
  afterEach(() => {
    delete process.env.NETLIFY;
    delete process.env.NETLIFY_BLOBS_CONTEXT;
    delete process.env.SITE_ID;
    setMock.mockClear();
  });

  it('detects Netlify Blob runtime when NETLIFY or SITE_ID is set', () => {
    expect(isNetlifyBlobRuntime()).toBe(false);
    process.env.NETLIFY = 'true';
    expect(isNetlifyBlobRuntime()).toBe(true);
  });

  it('stores uploaded images in Netlify Blobs when running on Netlify', async () => {
    process.env.NETLIFY = 'true';

    const file = new File([new Uint8Array([1, 2, 3, 4])], 'room.webp', {
      type: 'image/webp',
    });
    const fakeForm = new FormData();
    fakeForm.append('file', file);

    const req = {
      formData: async () => fakeForm,
    } as unknown as NextRequest;

    const result = await handleImageUpload(req, 'rooms');
    expect(result.url).toMatch(/^\/api\/uploads\/rooms\/[0-9a-f-]+\.webp$/);
    expect(setMock).toHaveBeenCalledTimes(1);
  });

  it('rejects unsupported MIME types fail-closed', async () => {
    const file = new File([new Uint8Array([1, 2, 3])], 'evil.svg', {
      type: 'image/svg+xml',
    });
    const fakeForm = new FormData();
    fakeForm.append('file', file);

    const req = {
      formData: async () => fakeForm,
    } as unknown as NextRequest;

    await expect(handleImageUpload(req, 'rooms')).rejects.toThrow(
      'Unsupported image format'
    );
  });
});
