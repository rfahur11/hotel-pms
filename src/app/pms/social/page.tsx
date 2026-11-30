'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ExternalLink,
  Film,
  Info,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { PmsNav } from '@/components/PmsNav';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

type SocialPlatform = 'INSTAGRAM' | 'TIKTOK' | 'YOUTUBE';

interface SocialHighlightRow {
  id: number;
  platform: SocialPlatform;
  title: string;
  postUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
  caption: string;
  sortOrder: number;
}

const PLATFORM_LABELS: Record<SocialPlatform, string> = {
  INSTAGRAM: 'Instagram',
  TIKTOK: 'TikTok',
  YOUTUBE: 'YouTube Shorts',
};

const COVER_PRESETS = [
  { label: 'Hotel Exterior', url: '/images/paradise/hero.jpg' },
  { label: 'Ballroom', url: '/images/paradise/ballroom.jpg' },
  { label: 'VIP Suite', url: '/images/paradise/room-suite.jpg' },
  { label: 'Deluxe Room', url: '/images/paradise/room-deluxe.jpg' },
  { label: 'Standard Room', url: '/images/paradise/room-standard.jpg' },
] as const;

const EMPTY_FORM = {
  id: 0,
  platform: 'INSTAGRAM' as SocialPlatform,
  title: '',
  postUrl: '',
  caption: '',
  thumbnailUrl: '',
};

function platformBadgeClass(platform: SocialPlatform) {
  switch (platform) {
    case 'INSTAGRAM':
      return 'border-fuchsia-200 bg-fuchsia-50/95 text-fuchsia-800';
    case 'TIKTOK':
      return 'border-slate-300 bg-white/95 text-slate-900';
    case 'YOUTUBE':
      return 'border-rose-200 bg-rose-50/95 text-rose-800';
  }
}

function getYoutubeThumbnail(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const shortsMatch = parsed.pathname.match(/\/shorts\/([^/?]+)/);
      if (shortsMatch?.[1]) {
        return `https://img.youtube.com/vi/${shortsMatch[1]}/hqdefault.jpg`;
      }
      const embedMatch = parsed.pathname.match(/\/embed\/([^/?]+)/);
      if (embedMatch?.[1]) {
        return `https://img.youtube.com/vi/${embedMatch[1]}/hqdefault.jpg`;
      }
      const v = parsed.searchParams.get('v');
      return v ? `https://img.youtube.com/vi/${v}/hqdefault.jpg` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function inferPlatformFromUrl(rawUrl: string): SocialPlatform | null {
  try {
    const host = new URL(rawUrl.trim()).hostname.toLowerCase();
    if (host.includes('tiktok.com')) return 'TIKTOK';
    if (host.includes('youtube.com') || host.includes('youtu.be')) return 'YOUTUBE';
    if (host.includes('instagram.com')) return 'INSTAGRAM';
    return null;
  } catch {
    return null;
  }
}

export default function PmsSocialPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<SocialHighlightRow[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);
  const [lastFetchedUrl, setLastFetchedUrl] = useState('');
  const [previewItem, setPreviewItem] = useState<SocialHighlightRow | null>(null);
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/pms/social-highlights', { cache: 'no-store' });
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
        setHighlights(json.highlights ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load social highlights.',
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

  const fetchCoverPreview = useCallback(
    async (targetUrl: string, targetPlatform: SocialPlatform) => {
      const trimmed = targetUrl.trim();
      if (!trimmed.startsWith('https://')) return;
      setFetchingPreview(true);
      setPreviewNotice(null);
      try {
        const res = await fetch('/api/social/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: trimmed, platform: targetPlatform }),
        });
        const json = await res.json();
        if (!res.ok) {
          setPreviewNotice(json?.message ?? 'Could not fetch cover preview.');
          return;
        }
        setLastFetchedUrl(trimmed);
        setForm((prev) => ({
          ...prev,
          thumbnailUrl: json.thumbnailUrl || prev.thumbnailUrl,
          title:
            !prev.title.trim() && json.suggestedTitle
              ? String(json.suggestedTitle).slice(0, 120)
              : prev.title,
        }));
        if (json.blocked && json.message) {
          setPreviewNotice(json.message);
        }
      } catch {
        setPreviewNotice('Could not auto-fetch cover — choose a preset below.');
      } finally {
        setFetchingPreview(false);
      }
    },
    [],
  );

  // Debounced auto-preview when pasting a new Official URL
  useEffect(() => {
    if (!modalOpen) return;
    const trimmed = form.postUrl.trim();
    if (!trimmed.startsWith('https://') || trimmed === lastFetchedUrl) return;
    try {
      new URL(trimmed);
    } catch {
      return;
    }

    const timer = window.setTimeout(() => {
      void fetchCoverPreview(trimmed, form.platform);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [modalOpen, form.postUrl, form.platform, lastFetchedUrl, fetchCoverPreview]);

  async function reload() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/pms/social-highlights', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setHighlights(json.highlights ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load social highlights.',
      );
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormError(null);
    setPreviewNotice(null);
    setLastFetchedUrl('');
    setModalOpen(true);
  }

  function openEdit(item: SocialHighlightRow) {
    setForm({
      id: item.id,
      platform: item.platform,
      title: item.title,
      postUrl: item.postUrl,
      caption: item.caption,
      thumbnailUrl: item.thumbnailUrl ?? '',
    });
    setFormError(null);
    setPreviewNotice(null);
    setLastFetchedUrl(item.postUrl);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const isEdit = form.id > 0;
      const res = await fetch(
        isEdit
          ? `/api/pms/social-highlights/${form.id}`
          : '/api/pms/social-highlights',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            platform: form.platform,
            title: form.title,
            postUrl: form.postUrl,
            caption: form.caption,
            thumbnailUrl: form.thumbnailUrl.trim(),
            ...(isEdit ? {} : { sortOrder: highlights.length }),
          }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setModalOpen(false);
      await reload();
      router.refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save video.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUploadCover(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setFormError(null);
    setPreviewNotice(null);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/upload/social', {
        method: 'POST',
        body,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.message ?? `Upload failed (HTTP ${res.status})`);
      }
      if (typeof json?.url === 'string') {
        setForm((prev) => ({ ...prev, thumbnailUrl: json.url }));
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Cover upload failed.');
    } finally {
      setUploadingCover(false);
      if (coverFileInputRef.current) {
        coverFileInputRef.current.value = '';
      }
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
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PmsNav />
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Social Media Video Catalog
            </h1>
            <p className="text-xs text-slate-600">
              Curate Instagram Reels, TikTok videos, and YouTube Shorts displayed on the public storefront.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void reload()}
              className="gap-1.5 border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button
              type="button"
              onClick={openCreate}
              className="gap-1.5 bg-[var(--brand-accent)] text-white hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Add Video Highlight
            </Button>
          </div>
        </div>

        {loading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="aspect-[9/16] animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-5">
            <div className="flex items-center gap-2 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void reload()}
              className="border-rose-300 bg-white text-rose-800"
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        )}

        {!loading && !error && highlights.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <Film className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-800">
              No social highlights yet
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Click &ldquo;Add Video Highlight&rdquo; to feature an Instagram Reel, TikTok, or YouTube Short.
            </p>
          </div>
        )}

        {!loading && !error && highlights.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {highlights.map((h) => {
              const cover =
                h.thumbnailUrl ||
                (h.platform === 'YOUTUBE' ? getYoutubeThumbnail(h.postUrl) : null);

              return (
                <Card
                  key={h.id}
                  className="flex flex-col overflow-hidden border-slate-200 bg-white shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewItem(h)}
                    className="group relative aspect-[9/16] w-full overflow-hidden bg-slate-900 text-left"
                  >
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt={h.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-[#133C2D] via-emerald-900 to-stone-800" />
                    )}

                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/35">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-white/25 text-white shadow-lg backdrop-blur-md transition-transform group-hover:scale-105">
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      </span>
                    </div>

                    <Badge
                      variant="outline"
                      className={cn(
                        'absolute left-3 top-3 text-[10px] font-semibold backdrop-blur-xs',
                        platformBadgeClass(h.platform),
                      )}
                    >
                      {PLATFORM_LABELS[h.platform]}
                    </Badge>
                  </button>

                  <CardContent className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="space-y-1">
                      <h3 className="truncate text-sm font-semibold text-slate-900">
                        {h.title}
                      </h3>
                      <p className="line-clamp-2 text-xs text-slate-600">
                        {h.caption}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => openEdit(h)}
                          className="gap-1 text-slate-700"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </Button>
                        <a
                          href={h.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            buttonVariants({ variant: 'outline', size: 'xs' }),
                            'gap-1 text-slate-700',
                          )}
                        >
                          <ExternalLink className="h-3 w-3" />
                          Open
                        </a>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => void handleDelete(h.id)}
                        aria-label={`Delete ${h.title}`}
                        className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      {/* Add / Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {form.id > 0 ? `Edit: ${form.title}` : 'Add Social Video Highlight'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Platform</Label>
                <Select
                  value={form.platform}
                  onValueChange={(val) => {
                    if (val) setForm((prev) => ({ ...prev, platform: val as SocialPlatform }));
                  }}
                >
                  <SelectTrigger className="w-full text-xs">
                    <SelectValue>{PLATFORM_LABELS[form.platform]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INSTAGRAM">Instagram</SelectItem>
                    <SelectItem value="TIKTOK">TikTok</SelectItem>
                    <SelectItem value="YOUTUBE">YouTube Shorts</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="social-title">Highlight Title</Label>
                <Input
                  id="social-title"
                  required
                  minLength={2}
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="VIP Suite & Ballroom Tour"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="social-url">Official URL (HTTPS)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="social-url"
                  type="url"
                  required
                  value={form.postUrl}
                  onChange={(e) => {
                    const nextUrl = e.target.value;
                    const detected = inferPlatformFromUrl(nextUrl);
                    setForm((prev) => ({
                      ...prev,
                      postUrl: nextUrl,
                      platform: detected ?? prev.platform,
                    }));
                  }}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData('text').trim();
                    if (!pasted) return;
                    const detected = inferPlatformFromUrl(pasted);
                    const nextPlatform = detected ?? form.platform;
                    if (detected) {
                      setForm((prev) => ({ ...prev, platform: detected }));
                    }
                    if (pasted.startsWith('https://')) {
                      void fetchCoverPreview(pasted, nextPlatform);
                    }
                  }}
                  placeholder="https://www.instagram.com/reel/..."
                  className="font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={fetchingPreview || !form.postUrl.trim().startsWith('https://')}
                  onClick={() => void fetchCoverPreview(form.postUrl, form.platform)}
                  className="shrink-0 gap-1 text-xs"
                >
                  {fetchingPreview ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
                  )}
                  Fetch Cover
                </Button>
              </div>
              <p className="text-[11px] text-slate-600">
                Tracking query parameters (such as ?utm_source=...) are stripped automatically on save.
              </p>
            </div>

            {previewNotice && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span>{previewNotice}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="social-caption">Short Caption</Label>
              <Input
                id="social-caption"
                required
                minLength={4}
                value={form.caption}
                onChange={(e) => setForm((prev) => ({ ...prev, caption: e.target.value }))}
                placeholder="Grand ballroom wedding setup in Sidareja"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="social-thumb">
                Cover Thumbnail URL <span className="font-normal text-slate-500">(Optional)</span>
              </Label>
              <div className="flex items-start gap-3">
                <div className="aspect-[9/16] w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  {form.thumbnailUrl.trim() ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.thumbnailUrl.trim()}
                      alt="Cover preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400">
                      <Film className="h-4 w-4" />
                      <span className="font-mono text-[10px] font-medium text-slate-500">
                        9:16
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  <Input
                    id="social-thumb"
                    value={form.thumbnailUrl}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, thumbnailUrl: e.target.value }))
                    }
                    placeholder="/images/paradise/ballroom.jpg or https://..."
                    className="font-mono text-xs"
                  />
                  <input
                    ref={coverFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleUploadCover(e.target.files)}
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COVER_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, thumbnailUrl: preset.url }))
                        }
                        className={cn(
                          'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
                          form.thumbnailUrl === preset.url
                            ? 'border-[var(--brand-accent)] bg-[var(--brand-accent)] text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={uploadingCover}
                      onClick={() => coverFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50"
                    >
                      {uploadingCover ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      Upload File
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-[var(--brand-accent)] text-white hover:opacity-90"
              >
                {submitting && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                {form.id > 0 ? 'Save Changes' : 'Add Video Highlight'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Video Embed Preview Modal */}
      <Dialog
        open={previewItem !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              {previewItem && (
                <Badge
                  variant="outline"
                  className={cn('text-[10px]', platformBadgeClass(previewItem.platform))}
                >
                  {PLATFORM_LABELS[previewItem.platform]}
                </Badge>
              )}
              <span className="truncate">{previewItem?.title}</span>
            </DialogTitle>
          </DialogHeader>
          {previewItem && (
            <div className="space-y-3">
              <div className="aspect-[9/16] max-h-[65vh] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-950">
                <iframe
                  src={previewItem.embedUrl}
                  title={previewItem.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <p className="text-xs text-slate-600">{previewItem.caption}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
