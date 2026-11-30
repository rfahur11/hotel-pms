'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { cn } from '@/lib/utils';

export interface FeaturedPackageRow {
  id: number;
  tag: string;
  tagId: string;
  title: string;
  titleId: string;
  description: string;
  descriptionId: string;
  highlight: string;
  highlightId: string;
  targetUrl: string;
  ctaLabel: string;
  ctaLabelId: string;
  isActive: boolean;
  sortOrder: number;
}

const TARGET_PRESETS = [
  { label: 'All Rooms', url: '/rooms' },
  { label: 'Deluxe King', url: '/rooms/deluxe-king' },
  { label: 'VIP Suite', url: '/rooms/vip-suite' },
  { label: 'Ballroom', url: '/ballroom' },
] as const;

const EMPTY_FORM = {
  id: 0,
  tag: '',
  tagId: '',
  title: '',
  titleId: '',
  description: '',
  descriptionId: '',
  highlight: '',
  highlightId: '',
  targetUrl: '/rooms',
  ctaLabel: 'Check Dates',
  ctaLabelId: 'Cek Tanggal',
  isActive: true,
};

export function FeaturedBundlesTab() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [packages, setPackages] = useState<FeaturedPackageRow[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadPackages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/pms/packages', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setPackages(json.packages ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bundles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/pms/packages', { cache: 'no-store' });
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
        setPackages(json.packages ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load bundles.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(pkg: FeaturedPackageRow) {
    setForm({
      id: pkg.id,
      tag: pkg.tag,
      tagId: pkg.tagId,
      title: pkg.title,
      titleId: pkg.titleId,
      description: pkg.description,
      descriptionId: pkg.descriptionId,
      highlight: pkg.highlight,
      highlightId: pkg.highlightId,
      targetUrl: pkg.targetUrl,
      ctaLabel: pkg.ctaLabel,
      ctaLabelId: pkg.ctaLabelId,
      isActive: pkg.isActive,
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function toggleActive(pkg: FeaturedPackageRow) {
    try {
      const res = await fetch(`/api/pms/packages/${pkg.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !pkg.isActive }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setPackages((prev) =>
        prev.map((item) =>
          item.id === pkg.id ? { ...item, isActive: !pkg.isActive } : item,
        ),
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Toggle failed.');
    }
  }

  async function handleDelete(id: number) {
    try {
      const res = await fetch(`/api/pms/packages/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setPackages((prev) => prev.filter((item) => item.id !== id));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    const isEdit = form.id > 0;
    try {
      const res = await fetch(
        isEdit ? `/api/pms/packages/${form.id}` : '/api/pms/packages',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tag: form.tag,
            tagId: form.tagId,
            title: form.title,
            titleId: form.titleId,
            description: form.description,
            descriptionId: form.descriptionId,
            highlight: form.highlight,
            highlightId: form.highlightId,
            targetUrl: form.targetUrl,
            ctaLabel: form.ctaLabel,
            ctaLabelId: form.ctaLabelId,
            isActive: form.isActive,
            ...(isEdit ? {} : { sortOrder: packages.length }),
          }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setModalOpen(false);
      await loadPackages();
      router.refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-600">
          Manage the homepage &ldquo;Stay &amp; Event Packages&rdquo; cards (up to 4 active bundles shown).
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadPackages()}
            className="gap-1.5 border-slate-300 bg-white text-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            className="gap-1.5 bg-[var(--brand-accent)] text-white hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Add Bundle
          </Button>
        </div>
      </div>

      {loading && (
        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      )}

      {!loading && error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadPackages()}
          >
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {packages.map((pkg) => (
            <Card
              key={pkg.id}
              className={!pkg.isActive ? 'border-slate-200 opacity-65' : 'border-slate-200'}
            >
              <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary" className="text-[11px]">
                      {pkg.tagId ? `${pkg.tagId} / ${pkg.tag}` : pkg.tag}
                    </Badge>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                      <ExternalLink className="h-3 w-3" />
                      {pkg.targetUrl}
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-slate-900">
                    {pkg.title}
                  </h3>
                  <p className="line-clamp-2 text-xs text-slate-600">
                    {pkg.description}
                  </p>
                  <p className="font-mono text-[11px] font-medium text-slate-700">
                    Perk: {pkg.highlight} · CTA: {pkg.ctaLabel}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => void toggleActive(pkg)}
                    className="gap-1 text-slate-700"
                  >
                    {pkg.isActive ? (
                      <>
                        <Eye className="h-3.5 w-3.5 text-emerald-700" />
                        Active
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                        Hidden
                      </>
                    )}
                  </Button>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => openEdit(pkg)}
                      className="gap-1 text-slate-700"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => void handleDelete(pkg.id)}
                      aria-label={`Delete ${pkg.title}`}
                      className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {form.id > 0 ? `Edit Bundle: ${form.title}` : 'Create Featured Bundle'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="pkg-tag">Category Badge (EN)</Label>
                <Input
                  id="pkg-tag"
                  required
                  value={form.tag}
                  onChange={(e) => setForm({ ...form, tag: e.target.value })}
                  placeholder="Business & Transit"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pkg-tag-id">Category Badge (ID)</Label>
                <Input
                  id="pkg-tag-id"
                  value={form.tagId}
                  onChange={(e) => setForm({ ...form, tagId: e.target.value })}
                  placeholder="Bisnis & Transit"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="pkg-title">Title (EN)</Label>
                <Input
                  id="pkg-title"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Weekend Family Suite"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pkg-title-id">Title (ID)</Label>
                <Input
                  id="pkg-title-id"
                  value={form.titleId}
                  onChange={(e) => setForm({ ...form, titleId: e.target.value })}
                  placeholder="Suite Keluarga Akhir Pekan"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="pkg-desc">Description (EN)</Label>
                <textarea
                  id="pkg-desc"
                  required
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pkg-desc-id">Description (ID)</Label>
                <textarea
                  id="pkg-desc-id"
                  rows={2}
                  value={form.descriptionId}
                  onChange={(e) => setForm({ ...form, descriptionId: e.target.value })}
                  className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="pkg-perk">Highlight Perk (EN)</Label>
                <Input
                  id="pkg-perk"
                  required
                  value={form.highlight}
                  onChange={(e) => setForm({ ...form, highlight: e.target.value })}
                  placeholder="Breakfast Included"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pkg-perk-id">Highlight Perk (ID)</Label>
                <Input
                  id="pkg-perk-id"
                  value={form.highlightId}
                  onChange={(e) => setForm({ ...form, highlightId: e.target.value })}
                  placeholder="Termasuk Sarapan"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkg-url">Target Action URL</Label>
              <Input
                id="pkg-url"
                required
                value={form.targetUrl}
                onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
                placeholder="/ballroom or /rooms/vip-suite"
                className="font-mono text-xs"
              />
              <div className="flex flex-wrap gap-1.5">
                {TARGET_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setForm({ ...form, targetUrl: preset.url })}
                    className={cn(
                      'rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                      form.targetUrl === preset.url
                        ? 'border-[var(--brand-accent)] bg-[var(--brand-accent)] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
                    )}
                  >
                    {preset.label} ({preset.url})
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="pkg-cta">CTA Label (EN)</Label>
                <Input
                  id="pkg-cta"
                  required
                  value={form.ctaLabel}
                  onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                  placeholder="Check Dates / Inquire Bundle"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pkg-cta-id">CTA Label (ID)</Label>
                <Input
                  id="pkg-cta-id"
                  value={form.ctaLabelId}
                  onChange={(e) => setForm({ ...form, ctaLabelId: e.target.value })}
                  placeholder="Cek Tanggal / Tanya Paket"
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[var(--brand-accent)] text-white hover:opacity-90"
              >
                {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Save Bundle
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
