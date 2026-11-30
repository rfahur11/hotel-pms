'use client';

import { useMemo, useRef, useState } from 'react';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import {
  ArrowRight,
  BedDouble,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  ImageOff,
  ImagePlus,
  Loader2,
  Maximize2,
  Plus,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatCurrencyIDR } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface RoomTypeFormState {
  id: number;
  name: string;
  slug: string;
  category: string;
  baseRateCents: number;
  sizeSqm: number;
  bedType: string;
  maxGuests: number;
  description: string;
  amenities: string[];
  images: string[];
  isActive: boolean;
}

interface RoomTypeDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: RoomTypeFormState;
  setForm: React.Dispatch<React.SetStateAction<RoomTypeFormState>>;
  slugEdited: boolean;
  setSlugEdited: (edited: boolean) => void;
  saving: boolean;
  formError: string | null;
  onSubmit: (e: React.FormEvent) => void;
}

const PRESET_AMENITIES = [
  'AC',
  'Wi-Fi',
  'Smart TV',
  'Hot Shower',
  'Breakfast Included',
  'Work Desk',
  'Balcony',
  'Mini Fridge',
] as const;

const BED_TYPE_OPTIONS = [
  '1 Queen Bed',
  '1 King Bed',
  '2 Twin Beds',
  '2 Queen Beds',
] as const;

const MAX_DESCRIPTION_LENGTH = 240;

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function RoomTypeDrawer({
  open,
  onOpenChange,
  form,
  setForm,
  slugEdited,
  setSlugEdited,
  saving,
  formError,
  onSubmit,
}: RoomTypeDrawerProps) {
  const [customAmenity, setCustomAmenity] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allAmenityChips = useMemo(() => {
    const presetSet = new Set<string>(PRESET_AMENITIES);
    const customExisting = form.amenities.filter((a) => !presetSet.has(a));
    return [...PRESET_AMENITIES, ...customExisting];
  }, [form.amenities]);

  const bedTypeChoices = useMemo(() => {
    const base = [...BED_TYPE_OPTIONS] as string[];
    if (form.bedType && !base.includes(form.bedType)) {
      base.push(form.bedType);
    }
    return base;
  }, [form.bedType]);

  function toggleAmenity(amenity: string) {
    setForm((prev) => {
      const exists = prev.amenities.includes(amenity);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a) => a !== amenity)
          : [...prev.amenities, amenity],
      };
    });
  }

  function handleAddCustomAmenity() {
    const trimmed = customAmenity.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(trimmed)
        ? prev.amenities
        : [...prev.amenities, trimmed],
    }));
    setCustomAmenity('');
  }

  function handleAddImageUrl() {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      images: prev.images.includes(trimmed) ? prev.images : [...prev.images, trimmed],
    }));
    setImageUrlInput('');
  }

  async function handleFileUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const body = new FormData();
        body.append('file', file);
        const res = await fetch('/api/pms/upload', {
          method: 'POST',
          body,
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.message ?? `Upload failed (HTTP ${res.status})`);
        }
        if (typeof json?.url === 'string') {
          uploadedUrls.push(json.url);
        }
      }
      if (uploadedUrls.length > 0) {
        setForm((prev) => ({
          ...prev,
          images: [...prev.images, ...uploadedUrls],
        }));
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function setAsCover(idx: number) {
    if (idx <= 0) return;
    setForm((prev) => {
      const next = [...prev.images];
      const [selected] = next.splice(idx, 1);
      if (!selected) return prev;
      return { ...prev, images: [selected, ...next] };
    });
  }

  function removeImage(idx: number) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  }

  const coverUrl = form.images[0] || '';
  const previewTitle = form.name.trim() || 'Untitled Room Type';
  const previewDesc =
    form.description.trim() ||
    'Add a concise hospitality description to showcase this room on the public storefront.';

  const previewCard = (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <Badge
          variant="outline"
          className="gap-1.5 border-[#D6CFC0] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-medium text-[#133C2D]"
        >
          <Sparkles className="h-3 w-3 text-[#C59B40]" />
          Live Public Storefront Preview
        </Badge>
        {!form.isActive && (
          <Badge
            variant="outline"
            className="border-amber-300 bg-amber-50 text-[11px] text-amber-800"
          >
            Hidden from Guests
          </Badge>
        )}
      </div>

      {/* Public Storefront Room Card Replica */}
      <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E6E1D6] bg-white shadow-xs">
        <div>
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100">
            {coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverUrl}
                alt={previewTitle}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-stone-400">
                <ImageOff className="h-7 w-7" />
                <span className="text-xs">No cover photo yet</span>
              </div>
            )}
            <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-medium text-[#133C2D] shadow-xs">
              {form.category}
            </span>
          </div>

          <div className="p-5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-serif text-xl font-semibold text-[#133C2D]">
                {previewTitle}
              </h3>
              <span className="shrink-0 rounded-full bg-[#E8F1EC] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#133C2D]">
                Available
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[#5C6660]">
              <span className="inline-flex items-center gap-1">
                <Maximize2 className="h-3 w-3" />
                {form.sizeSqm || 0} m²
              </span>
              <span className="inline-flex items-center gap-1">
                <BedDouble className="h-3 w-3" />
                {form.bedType}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3" />
                Max {form.maxGuests || 1}
              </span>
            </div>

            <p className="mt-2.5 line-clamp-2 text-xs leading-5 text-[#5C6660]">
              {previewDesc}
            </p>

            {form.amenities.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {form.amenities.slice(0, 4).map((amenity) => (
                  <span
                    key={amenity}
                    className="rounded-md bg-[#F0ECE1] px-2 py-0.5 text-[11px] text-[#3E4741]"
                  >
                    {amenity}
                  </span>
                ))}
                {form.amenities.length > 4 && (
                  <span className="rounded-md bg-[#F0ECE1] px-2 py-0.5 font-mono text-[11px] text-[#3E4741]">
                    +{form.amenities.length - 4}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-[#E6E1D6] p-5 pt-4">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="font-mono text-base font-semibold text-[#133C2D]">
                {formatCurrencyIDR(
                  Number.isFinite(form.baseRateCents) ? form.baseRateCents : 0,
                )}
              </p>
              <p className="text-[11px] text-[#5C6660]">
                per night · max {form.maxGuests || 1}
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-xs font-medium text-[#133C2D]">
                {formatCurrencyIDR(
                  Number.isFinite(form.baseRateCents) ? form.baseRateCents : 0,
                )}
              </p>
              <p className="text-[11px] text-[#5C6660]">1 night</p>
            </div>
          </div>

          <div className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-accent)] px-4 py-2.5 text-xs font-medium text-white">
            Book Now
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </div>
      </article>
    </div>
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs transition-opacity data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup
          aria-label={form.id > 0 ? `Edit ${form.name}` : 'Create Room Type'}
          className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full max-w-full flex-col border-l border-slate-200 bg-white shadow-2xl outline-none data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right sm:max-w-2xl lg:max-w-5xl"
        >
          {/* Sticky Top Action Bar */}
          <header className="sticky top-0 z-20 flex flex-col gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
            <div className="flex items-start justify-between gap-3 min-w-0">
              <div className="min-w-0">
                <h2 className="truncate font-serif text-lg font-semibold text-slate-900">
                  {form.id > 0 ? `Edit: ${form.name || 'Room Type'}` : 'Create Room Type'}
                </h2>
                <p className="truncate font-mono text-[11px] text-slate-600">
                  /rooms/{form.slug || 'room-slug'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close drawer"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end sm:gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({ ...prev, isActive: !prev.isActive }))
                }
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  form.isActive
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200',
                )}
              >
                {form.isActive ? (
                  <>
                    <Eye className="h-3.5 w-3.5 text-emerald-700" />
                    <span className="sm:hidden">Active</span>
                    <span className="hidden sm:inline">Active on Public Site</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                    <span>Hidden</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  form="room-type-drawer-form"
                  size="sm"
                  disabled={saving || uploading}
                  className="gap-1.5 bg-[var(--brand-accent)] text-white hover:opacity-90"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Save</span>
                  <span className="hidden sm:inline">Room Type</span>
                </Button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label="Close drawer"
                  className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-flex"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Split-Screen Body */}
          <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[1fr_360px]">
            {/* Left Column: Ergonomic Form Sections */}
            <form
              id="room-type-drawer-form"
              onSubmit={onSubmit}
              className="min-w-0 space-y-6 p-4 sm:p-6 lg:overflow-y-auto"
            >
              {/* Mobile & Tablet On-Demand Live Preview Toggle */}
              <div className="lg:hidden">
                <button
                  type="button"
                  onClick={() => setShowMobilePreview((prev) => !prev)}
                  className="flex w-full items-center justify-between rounded-xl border border-[#E6E1D6] bg-[#F7F5F0] px-4 py-2.5 text-xs font-semibold text-[#133C2D] transition-colors hover:bg-[#EFECE4]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-[#C59B40]" />
                    <span>
                      {showMobilePreview ? 'Hide Live Card Preview' : 'Show Live Card Preview'}
                    </span>
                  </span>
                  {showMobilePreview ? (
                    <ChevronUp className="h-4 w-4 text-[#5C6660]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#5C6660]" />
                  )}
                </button>
                {showMobilePreview && (
                  <div className="mt-3 rounded-2xl border border-[#E6E1D6] bg-[#F7F5F0] p-4">
                    {previewCard}
                  </div>
                )}
              </div>
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                  {formError}
                </div>
              )}

              {/* Section 1: Basic Identity & Pricing */}
              <section className="space-y-4">
                <h3 className="text-xs font-semibold tracking-wider text-slate-600 uppercase">
                  Basic Identity &amp; Pricing
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="rt-name">Room Name</Label>
                    <Input
                      id="rt-name"
                      required
                      value={form.name}
                      placeholder="e.g. Executive Suite"
                      onChange={(e) => {
                        const nextName = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          name: nextName,
                          slug:
                            prev.id === 0 && !slugEdited
                              ? toSlug(nextName)
                              : prev.slug,
                        }));
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rt-slug">URL Slug</Label>
                    <Input
                      id="rt-slug"
                      required
                      value={form.slug}
                      placeholder="executive-suite"
                      onChange={(e) => {
                        setSlugEdited(true);
                        setForm((prev) => ({ ...prev, slug: e.target.value }));
                      }}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Select
                      value={form.category}
                      onValueChange={(val) => {
                        if (val) setForm((prev) => ({ ...prev, category: val }));
                      }}
                    >
                      <SelectTrigger className="w-full text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Standard & Deluxe">
                          Standard &amp; Deluxe
                        </SelectItem>
                        <SelectItem value="Suites">Suites</SelectItem>
                        <SelectItem value="Family">Family</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="rt-rate">Nightly Rate (IDR)</Label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs font-medium text-slate-600">
                        Rp
                      </span>
                      <Input
                        id="rt-rate"
                        type="number"
                        required
                        min={1}
                        value={form.baseRateCents}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            baseRateCents: Number(e.target.value),
                          }))
                        }
                        className="pl-9 font-mono text-xs"
                      />
                    </div>
                    <p className="font-mono text-[11px] text-emerald-700">
                      Public display:{' '}
                      {formatCurrencyIDR(
                        Number.isFinite(form.baseRateCents) ? form.baseRateCents : 0,
                      )}{' '}
                      / night
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 2: Room Specifications */}
              <section className="space-y-4 border-t border-slate-100 pt-5">
                <h3 className="text-xs font-semibold tracking-wider text-slate-600 uppercase">
                  Room Specifications
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="rt-size">Size (m²)</Label>
                    <Input
                      id="rt-size"
                      type="number"
                      required
                      min={8}
                      value={form.sizeSqm}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          sizeSqm: Number(e.target.value),
                        }))
                      }
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rt-guests">Max Guests</Label>
                    <Input
                      id="rt-guests"
                      type="number"
                      required
                      min={1}
                      max={12}
                      value={form.maxGuests}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          maxGuests: Number(e.target.value),
                        }))
                      }
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Bed Type</Label>
                    <Select
                      value={form.bedType}
                      onValueChange={(val) => {
                        if (val) setForm((prev) => ({ ...prev, bedType: val }));
                      }}
                    >
                      <SelectTrigger className="w-full text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {bedTypeChoices.map((bed) => (
                          <SelectItem key={bed} value={bed}>
                            {bed}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </section>

              {/* Section 3: Description */}
              <section className="space-y-2 border-t border-slate-100 pt-5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="rt-desc">Description</Label>
                  <span className="font-mono text-[11px] text-slate-600">
                    {form.description.length} / {MAX_DESCRIPTION_LENGTH}
                  </span>
                </div>
                <textarea
                  id="rt-desc"
                  required
                  rows={3}
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Describe the room atmosphere, view, and key comfort highlights..."
                  className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                />
              </section>

              {/* Section 4: Interactive Amenities Selector */}
              <section className="space-y-3 border-t border-slate-100 pt-5">
                <Label>Room Amenities</Label>
                <div className="flex flex-wrap gap-2">
                  {allAmenityChips.map((amenity) => {
                    const selected = form.amenities.includes(amenity);
                    return (
                      <button
                        key={amenity}
                        type="button"
                        onClick={() => toggleAmenity(amenity)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                          selected
                            ? 'border-[var(--brand-accent)] bg-[var(--brand-accent)] text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
                        )}
                      >
                        {selected && <Check className="h-3 w-3" />}
                        {amenity}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Input
                    value={customAmenity}
                    onChange={(e) => setCustomAmenity(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomAmenity();
                      }
                    }}
                    placeholder="Add custom amenity (e.g. Bathtub, Terrace)..."
                    className="min-w-0 flex-1 text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddCustomAmenity}
                    className="shrink-0 gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
              </section>

              {/* Section 5: Room Gallery Manager */}
              <section className="space-y-3 border-t border-slate-100 pt-5">
                <Label>Room Gallery</Label>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    void handleFileUpload(e.dataTransfer.files);
                  }}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors',
                    dragActive
                      ? 'border-emerald-600 bg-emerald-50/70'
                      : 'border-slate-300 bg-slate-50/60 hover:border-slate-400',
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => void handleFileUpload(e.target.files)}
                  />
                  {uploading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
                  ) : (
                    <Upload className="h-6 w-6 text-slate-500" />
                  )}
                  <p className="mt-2 text-xs font-medium text-slate-800">
                    Drag &amp; drop room photos here, or{' '}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
                    >
                      Upload Photos
                    </button>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    JPEG, PNG, or WebP up to 5 MB each
                  </p>
                </div>

                {uploadError && (
                  <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                    {uploadError}
                  </p>
                )}

                <div className="flex items-center gap-2">
                  <div className="relative min-w-0 flex-1">
                    <ImagePlus className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    <Input
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                      placeholder="https://... or /images/paradise/room-deluxe.jpg"
                      className="pl-9 font-mono text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddImageUrl}
                    className="shrink-0 gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Image URL
                  </Button>
                </div>

                {form.images.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-3">
                    {form.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Room photo ${idx + 1}`}
                          className="h-24 w-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute left-2 top-2 rounded bg-emerald-700 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white shadow-xs">
                            COVER
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          aria-label={`Remove photo ${idx + 1}`}
                          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white transition-colors hover:bg-rose-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => setAsCover(idx)}
                            className="absolute inset-x-0 bottom-0 bg-slate-900/75 py-1 text-center text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100"
                          >
                            Set as Cover
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </form>

            {/* Right Column: Sticky Live Storefront Preview (Desktop lg+) */}
            <aside className="hidden border-l border-[#E6E1D6] bg-[#F7F5F0] p-6 lg:block">
              <div className="lg:sticky lg:top-6">{previewCard}</div>
            </aside>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
