import { describe, it, expect } from 'vitest';
import { buildOfficialEmbedUrl } from '@/services/social';

describe('Social Video Embed URL Security & Parsing', () => {
  it('converts Instagram Reel URL to official embed URL', () => {
    const embed = buildOfficialEmbedUrl(
      'INSTAGRAM',
      'https://www.instagram.com/reel/C8xYz123AbC/?igsh=demo'
    );
    expect(embed).toBe('https://www.instagram.com/reel/C8xYz123AbC/embed');
  });

  it('converts TikTok video URL to official embed URL', () => {
    const embed = buildOfficialEmbedUrl(
      'TIKTOK',
      'https://www.tiktok.com/@paradise_sidareja/video/7399123456789012345'
    );
    expect(embed).toBe('https://www.tiktok.com/embed/v2/7399123456789012345');
  });

  it('converts YouTube Shorts and youtu.be URLs to official embed URL', () => {
    expect(
      buildOfficialEmbedUrl('YOUTUBE', 'https://www.youtube.com/shorts/dQw4w9WgXcQ')
    ).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    expect(
      buildOfficialEmbedUrl('YOUTUBE', 'https://youtu.be/dQw4w9WgXcQ')
    ).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
  });

  it('rejects javascript: XSS and untrusted domains', () => {
    expect(() =>
      buildOfficialEmbedUrl('INSTAGRAM', 'javascript:alert(1)')
    ).toThrow();
    expect(() =>
      buildOfficialEmbedUrl('INSTAGRAM', 'https://evil.example.com/reel/123')
    ).toThrow(/instagram\.com/);
    expect(() =>
      buildOfficialEmbedUrl('YOUTUBE', 'http://www.youtube.com/watch?v=dQw4w9WgXcQ')
    ).toThrow(/HTTPS/);
  });
});
