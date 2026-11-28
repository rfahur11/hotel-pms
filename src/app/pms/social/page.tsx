'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Film,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { PmsNav } from '@/components/PmsNav';

interface SocialHighlightRow {
  id: number;
  platform: 'INSTAGRAM' | 'TIKTOK' | 'YOUTUBE';
  title: string;
  postUrl: string;
  embedUrl: string;
  caption: string;
  sortOrder: number;
}

export default function PmsSocialPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<SocialHighlightRow[]>([]);

  const [platform, setPlatform] = useState<'INSTAGRAM' | 'TIKTOK' | 'YOUTUBE'>(
    'INSTAGRAM'
  );
  const [title, setTitle] = useState('');
  const [postUrl, setPostUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/pms/social-highlights');
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
        setHighlights(json.highlights ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load social highlights.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function reload() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/pms/social-highlights');
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setHighlights(json.highlights ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load social highlights.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch('/api/pms/social-highlights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          title,
          postUrl,
          caption,
          sortOrder: highlights.length,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setTitle('');
      setPostUrl('');
      setCaption('');
      await reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to add video.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      const res = await fetch(`/api/pms/social-highlights/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json?.message ?? `HTTP ${res.status}`);
      }
      setHighlights((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <PmsNav />
      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        <div>
          <h1 className="text-xl font-semibold">Social Media Video Catalog</h1>
          <p className="text-xs text-stone-500">
            Curate official Instagram Reels, TikTok videos, or YouTube Shorts shown on the public homepage.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"
        >
          <h2 className="text-sm font-semibold">Add Social Video Highlight</h2>

          {formError && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) =>
                  setPlatform(
                    e.target.value as 'INSTAGRAM' | 'TIKTOK' | 'YOUTUBE'
                  )
                }
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              >
                <option value="INSTAGRAM">INSTAGRAM</option>
                <option value="TIKTOK">TIKTOK</option>
                <option value="YOUTUBE">YOUTUBE</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-stone-700">
                Highlight Title
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VIP Suite & Ballroom Tour"
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Official Post / Reel URL (HTTPS)
              </label>
              <input
                type="url"
                required
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                placeholder="https://www.instagram.com/reel/..."
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700">
                Short Caption (Optional)
              </label>
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Spacious parking and ballroom setup"
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Add to Catalog
            </button>
          </div>
        </form>

        {loading && (
          <div className="h-40 animate-pulse rounded-xl border border-stone-200 bg-white" />
        )}

        {!loading && error && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void reload()}
              className="inline-flex items-center gap-1 rounded border border-red-300 bg-white px-3 py-1 font-medium"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}

        {!loading && !error && highlights.length === 0 && (
          <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
            <Film className="mx-auto h-7 w-7 text-stone-400" />
            <p className="mt-2 text-sm font-medium">No social videos added yet</p>
            <p className="mt-1 text-xs text-stone-500">
              Paste an official Instagram Reel, TikTok, or YouTube Shorts link above.
            </p>
          </div>
        )}

        {!loading && !error && highlights.length > 0 && (
          <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
            {highlights.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-stone-700">
                      {item.platform}
                    </span>
                    <span className="text-sm font-semibold text-stone-900">
                      {item.title}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-stone-500">
                    {item.postUrl}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={item.postUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
