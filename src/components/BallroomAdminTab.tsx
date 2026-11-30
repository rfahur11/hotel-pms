'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { BallroomGallerySlot, BallroomSeatingLayout } from '@/db/schema';
import { useLanguage } from '@/lib/i18n';
import { broadcastParadiseSync } from '@/lib/broadcast';
import { cn } from '@/lib/utils';

interface BallroomProfileDto {
  id: number;
  galleryImages: BallroomGallerySlot[];
  totalArea: string;
  ceilingHeight: string;
  parkingCapacity: string;
  stageSoundSpec: string;
  wifiSpec: string;
  virtualTourUrl: string;
  seatingLayouts: BallroomSeatingLayout[];
}

interface BallroomPackageDto {
  id: number;
  slug: string;
  eventType: string;
  badgeId: string;
  badgeEn: string;
  titleId: string;
  titleEn: string;
  subtitleId: string;
  subtitleEn: string;
  inclusionsId: string[];
  inclusionsEn: string[];
  sortOrder: number;
  isActive: boolean;
}

interface BallroomInquiryDto {
  id: number;
  eventType: string;
  preferredDate: string;
  guestCount: number;
  contactName: string;
  whatsappNumber: string;
  notes: string;
  status: 'NEW' | 'CONTACTED' | 'CONFIRMED' | 'CANCELLED';
  createdAt: string;
}

interface PackageFormState {
  id: number;
  slug: string;
  eventType: string;
  badgeId: string;
  badgeEn: string;
  titleId: string;
  titleEn: string;
  subtitleId: string;
  subtitleEn: string;
  inclusionsIdText: string;
  inclusionsEnText: string;
  sortOrder: string;
  isActive: boolean;
}

const EMPTY_PKG_FORM: PackageFormState = {
  id: 0,
  slug: '',
  eventType: 'Wedding',
  badgeId: '',
  badgeEn: '',
  titleId: '',
  titleEn: '',
  subtitleId: '',
  subtitleEn: '',
  inclusionsIdText: '',
  inclusionsEnText: '',
  sortOrder: '0',
  isActive: true,
};

const INQUIRY_STATUS_CLASS: Record<BallroomInquiryDto['status'], string> = {
  NEW: 'border-amber-200 bg-amber-50 text-amber-800',
  CONTACTED: 'border-sky-200 bg-sky-50 text-sky-800',
  CONFIRMED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  CANCELLED: 'border-rose-200 bg-rose-50 text-rose-800',
};

export function BallroomAdminTab() {
  const { locale } = useLanguage();
  const isId = locale === 'id';

  const [subTab, setSubTab] = useState<'profile' | 'packages' | 'inquiries'>('profile');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [profile, setProfile] = useState<BallroomProfileDto | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);

  const [packages, setPackages] = useState<BallroomPackageDto[]>([]);
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [pkgForm, setPkgForm] = useState<PackageFormState>(EMPTY_PKG_FORM);
  const [savingPkg, setSavingPkg] = useState(false);
  const [pkgError, setPkgError] = useState<string | null>(null);

  const [inquiries, setInquiries] = useState<BallroomInquiryDto[]>([]);
  const [updatingInquiryId, setUpdatingInquiryId] = useState<number | null>(null);

  const [contentLang, setContentLang] = useState<'id' | 'en'>('id');

  // Slot modal state
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [editingSlotIdx, setEditingSlotIdx] = useState<number | null>(null);
  const [slotForm, setSlotForm] = useState<BallroomGallerySlot>({
    url: '',
    titleId: '',
    titleEn: '',
    captionId: '',
    captionEn: '',
  });

  // Seating layout modal state
  const [layoutModalOpen, setLayoutModalOpen] = useState(false);
  const [editingLayoutIdx, setEditingLayoutIdx] = useState<number | null>(null);
  const [layoutForm, setLayoutForm] = useState<BallroomSeatingLayout>({
    key: '',
    nameId: '',
    nameEn: '',
    capacityId: '',
    capacityEn: '',
    detailId: '',
    detailEn: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profRes, pkgRes, inqRes] = await Promise.all([
        fetch('/api/pms/ballroom/profile', { cache: 'no-store' }),
        fetch('/api/pms/ballroom/packages', { cache: 'no-store' }),
        fetch('/api/pms/ballroom/inquiries', { cache: 'no-store' }),
      ]);
      const [profJson, pkgJson, inqJson] = await Promise.all([
        profRes.json(),
        pkgRes.json(),
        inqRes.json(),
      ]);
      if (!profRes.ok) throw new Error(profJson?.message ?? `HTTP ${profRes.status}`);
      if (!pkgRes.ok) throw new Error(pkgJson?.message ?? `HTTP ${pkgRes.status}`);
      if (!inqRes.ok) throw new Error(inqJson?.message ?? `HTTP ${inqRes.status}`);

      setProfile(profJson.profile ?? null);
      setPackages(pkgJson.packages ?? []);
      setInquiries(inqJson.inquiries ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load ballroom data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [profRes, pkgRes, inqRes] = await Promise.all([
          fetch('/api/pms/ballroom/profile', { cache: 'no-store' }),
          fetch('/api/pms/ballroom/packages', { cache: 'no-store' }),
          fetch('/api/pms/ballroom/inquiries', { cache: 'no-store' }),
        ]);
        const [profJson, pkgJson, inqJson] = await Promise.all([
          profRes.json(),
          pkgRes.json(),
          inqRes.json(),
        ]);
        if (cancelled) return;
        if (!profRes.ok) throw new Error(profJson?.message ?? `HTTP ${profRes.status}`);
        if (!pkgRes.ok) throw new Error(pkgJson?.message ?? `HTTP ${pkgRes.status}`);
        if (!inqRes.ok) throw new Error(inqJson?.message ?? `HTTP ${inqRes.status}`);

        setProfile(profJson.profile ?? null);
        setPackages(pkgJson.packages ?? []);
        setInquiries(inqJson.inquiries ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load ballroom data.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function saveProfile() {
    if (!profile) return;
    setSavingProfile(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/pms/ballroom/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          galleryImages: profile.galleryImages,
          totalArea: profile.totalArea,
          ceilingHeight: profile.ceilingHeight,
          parkingCapacity: profile.parkingCapacity,
          stageSoundSpec: profile.stageSoundSpec,
          wifiSpec: profile.wifiSpec,
          virtualTourUrl: profile.virtualTourUrl,
          seatingLayouts: profile.seatingLayouts,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setProfile(json.profile);
      broadcastParadiseSync('ballroom');
      setNotice(
        isId
          ? 'Profil & Galeri Ballroom tersimpan ke PostgreSQL.'
          : 'Ballroom profile & gallery saved to PostgreSQL.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    await saveProfile();
  }

  function openEditSlot(idx: number) {
    if (!profile || !profile.galleryImages[idx]) return;
    setEditingSlotIdx(idx);
    setSlotForm({ ...profile.galleryImages[idx] });
    setSlotModalOpen(true);
  }

  function handleSaveSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || editingSlotIdx === null) return;
    const next = [...profile.galleryImages];
    next[editingSlotIdx] = { ...slotForm };
    setProfile({ ...profile, galleryImages: next });
    setSlotModalOpen(false);
  }

  function openEditLayout(idx: number) {
    if (!profile || !profile.seatingLayouts[idx]) return;
    setEditingLayoutIdx(idx);
    setLayoutForm({ ...profile.seatingLayouts[idx] });
    setLayoutModalOpen(true);
  }

  function handleSaveLayout(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || editingLayoutIdx === null) return;
    const next = [...profile.seatingLayouts];
    next[editingLayoutIdx] = { ...layoutForm };
    setProfile({ ...profile, seatingLayouts: next });
    setLayoutModalOpen(false);
  }

  function openCreatePackage() {
    setPkgForm(EMPTY_PKG_FORM);
    setPkgError(null);
    setPkgModalOpen(true);
  }

  function openEditPackage(pkg: BallroomPackageDto) {
    setPkgForm({
      id: pkg.id,
      slug: pkg.slug,
      eventType: pkg.eventType,
      badgeId: pkg.badgeId,
      badgeEn: pkg.badgeEn,
      titleId: pkg.titleId,
      titleEn: pkg.titleEn,
      subtitleId: pkg.subtitleId,
      subtitleEn: pkg.subtitleEn,
      inclusionsIdText: pkg.inclusionsId.join('\n'),
      inclusionsEnText: pkg.inclusionsEn.join('\n'),
      sortOrder: String(pkg.sortOrder),
      isActive: pkg.isActive,
    });
    setPkgError(null);
    setPkgModalOpen(true);
  }

  async function handleSavePackage(e: React.FormEvent) {
    e.preventDefault();
    setSavingPkg(true);
    setPkgError(null);
    try {
      const payload = {
        slug: pkgForm.slug.trim(),
        eventType: pkgForm.eventType,
        badgeId: pkgForm.badgeId.trim(),
        badgeEn: pkgForm.badgeEn.trim(),
        titleId: pkgForm.titleId.trim(),
        titleEn: pkgForm.titleEn.trim(),
        subtitleId: pkgForm.subtitleId.trim(),
        subtitleEn: pkgForm.subtitleEn.trim(),
        inclusionsId: pkgForm.inclusionsIdText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        inclusionsEn: pkgForm.inclusionsEnText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        sortOrder: Number(pkgForm.sortOrder) || 0,
        isActive: pkgForm.isActive,
      };
      const isEdit = pkgForm.id > 0;
      const res = await fetch(
        isEdit
          ? `/api/pms/ballroom/packages/${pkgForm.id}`
          : '/api/pms/ballroom/packages',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setPkgModalOpen(false);
      broadcastParadiseSync('ballroom');
      await loadAll();
    } catch (err) {
      setPkgError(err instanceof Error ? err.message : 'Failed to save package.');
    } finally {
      setSavingPkg(false);
    }
  }

  async function togglePackageActive(pkg: BallroomPackageDto) {
    try {
      const res = await fetch(`/api/pms/ballroom/packages/${pkg.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !pkg.isActive }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      broadcastParadiseSync('ballroom');
      setPackages((prev) =>
        prev.map((p) => (p.id === pkg.id ? { ...p, isActive: !pkg.isActive } : p)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Toggle failed.');
    }
  }

  async function deletePackage(pkg: BallroomPackageDto) {
    if (
      !window.confirm(
        isId
          ? `Hapus paket "${pkg.titleId}"?`
          : `Delete package "${pkg.titleEn}"?`,
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/pms/ballroom/packages/${pkg.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      broadcastParadiseSync('ballroom');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  async function updateInquiryStatus(
    id: number,
    status: BallroomInquiryDto['status'],
  ) {
    setUpdatingInquiryId(id);
    setError(null);
    try {
      const res = await fetch(`/api/pms/ballroom/inquiries/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      broadcastParadiseSync('ballroom');
      setInquiries((prev) =>
        prev.map((inq) => (inq.id === id ? { ...inq, status } : inq)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setUpdatingInquiryId(null);
    }
  }

  if (loading) {
    return (
      <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
    );
  }

  return (
    <div className="space-y-6">
      {/* Sub-navigation pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setSubTab('profile')}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
              subTab === 'profile'
                ? 'bg-[var(--brand-accent)] text-white'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            {isId ? 'Galeri & Spesifikasi' : 'Gallery & Specs'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('packages')}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
              subTab === 'packages'
                ? 'bg-[var(--brand-accent)] text-white'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            {isId ? `Paket Acara (${packages.length})` : `Event Packages (${packages.length})`}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('inquiries')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
              subTab === 'inquiries'
                ? 'bg-[var(--brand-accent)] text-white'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            <span>{isId ? 'Permintaan Masuk' : 'Inquiries'}</span>
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none',
                subTab === 'inquiries'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-700',
              )}
            >
              {inquiries.length}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {subTab === 'profile' && (
            <div
              role="group"
              aria-label="Content language toggle"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold"
            >
              <button
                type="button"
                onClick={() => setContentLang('id')}
                className={cn(
                  'rounded-md px-2.5 py-1 transition-colors',
                  contentLang === 'id'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900',
                )}
              >
                Bahasa Indonesia
              </button>
              <button
                type="button"
                onClick={() => setContentLang('en')}
                className={cn(
                  'rounded-md px-2.5 py-1 transition-colors',
                  contentLang === 'en'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900',
                )}
              >
                English
              </button>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadAll()}
            className="gap-1.5 border-slate-300 bg-white text-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {isId ? 'Muat Ulang' : 'Refresh'}
          </Button>
          {subTab === 'profile' && profile && (
            <Button
              type="button"
              size="sm"
              disabled={savingProfile}
              onClick={() => void saveProfile()}
              className="gap-1.5 bg-[var(--brand-accent)] text-white hover:opacity-90"
            >
              <Save className="h-3.5 w-3.5" />
              {savingProfile
                ? '...'
                : isId
                  ? 'Simpan Profil Ballroom'
                  : 'Save Ballroom Profile'}
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* SUBTAB 1: PROFILE, GALLERY & SEATING */}
      {subTab === 'profile' && profile && (
        <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-6">
          {/* Section 1: Technical Specs & 360 Virtual Tour */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {isId ? '1. Spesifikasi Teknis & Tur Virtual 360°' : '1. Technical Specs & 360° Virtual Tour'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isId
                    ? 'Metrik utama properti yang ditampilkan pada kartu ringkasan spesifikasi publik.'
                    : 'Core venue specifications displayed on public overview cards.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label className="text-xs">{isId ? 'Luas Total' : 'Total Area'}</Label>
                <Input
                  value={profile.totalArea}
                  onChange={(e) =>
                    setProfile({ ...profile, totalArea: e.target.value })
                  }
                  placeholder="520 m²"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{isId ? 'Tinggi Plafon' : 'Ceiling Height'}</Label>
                <Input
                  value={profile.ceilingHeight}
                  onChange={(e) =>
                    setProfile({ ...profile, ceilingHeight: e.target.value })
                  }
                  placeholder="5.5 m"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{isId ? 'Kapasitas Parkir' : 'Parking Capacity'}</Label>
                <Input
                  value={profile.parkingCapacity}
                  onChange={(e) =>
                    setProfile({ ...profile, parkingCapacity: e.target.value })
                  }
                  placeholder="60+"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{isId ? 'Panggung & Audio' : 'Stage & Sound'}</Label>
                <Input
                  value={profile.stageSoundSpec}
                  onChange={(e) =>
                    setProfile({ ...profile, stageSoundSpec: e.target.value })
                  }
                  placeholder="Pro Audio + Lighting"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{isId ? 'Konektivitas Wi-Fi' : 'Wi-Fi Connectivity'}</Label>
                <Input
                  value={profile.wifiSpec}
                  onChange={(e) =>
                    setProfile({ ...profile, wifiSpec: e.target.value })
                  }
                  placeholder="100 Mbps Fiber Wi-Fi"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{isId ? 'URL Tur Virtual 360° (Opsional)' : '360° Virtual Tour URL (Optional)'}</Label>
                <Input
                  value={profile.virtualTourUrl}
                  placeholder="https://..."
                  onChange={(e) =>
                    setProfile({ ...profile, virtualTourUrl: e.target.value })
                  }
                />
              </div>
            </div>
          </section>

          {/* Section 2: 5 Gallery Slots Visual Cards */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {isId ? '2. Galeri Foto Ballroom (5 Slot)' : '2. Ballroom Gallery Photos (5 Slots)'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isId
                    ? 'Klik tombol Edit pada kartu slot untuk mengganti foto, judul, dan keterangan.'
                    : 'Click Edit on any slot card to update photo, title, and caption.'}
                </p>
              </div>
              <Badge variant="outline" className="font-mono text-[11px] text-slate-600">
                {contentLang === 'id' ? 'Tampilan: Bahasa Indonesia' : 'View: English'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
              {profile.galleryImages.map((slot, idx) => {
                const title = contentLang === 'id' ? slot.titleId : slot.titleEn;
                const caption = contentLang === 'id' ? slot.captionId : slot.captionEn;
                return (
                  <div
                    key={idx}
                    className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 shadow-2xs transition hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100">
                      {slot.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={slot.url}
                          alt={title || `Slot #${idx + 1}`}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                          No Photo
                        </div>
                      )}
                      <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-xs">
                        Slot #{idx + 1}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3">
                      <div className="space-y-1">
                        <p className="line-clamp-1 font-serif text-xs font-semibold text-slate-900" title={title}>
                          {title || (isId ? 'Tanpa Judul' : 'Untitled')}
                        </p>
                        <p className="line-clamp-1 text-[11px] text-slate-500" title={caption}>
                          {caption || '—'}
                        </p>
                      </div>

                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => openEditSlot(idx)}
                        className="mt-3 w-full gap-1 border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil className="h-3 w-3" />
                        {isId ? 'Edit Foto' : 'Edit Photo'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 3: Seating Layouts Summary Cards */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {isId ? '3. Kapasitas & Konfigurasi Tata Ruang' : '3. Seating Layouts & Capacities'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isId
                    ? 'Konfigurasi denah kursi aula yang dapat dipilih atau dilihat tamu acara.'
                    : 'Ballroom seating arrangements and guest capacities.'}
                </p>
              </div>
              <Badge variant="outline" className="font-mono text-[11px] text-slate-600">
                {contentLang === 'id' ? 'Tampilan: Bahasa Indonesia' : 'View: English'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {profile.seatingLayouts.map((layout, idx) => {
                const name = contentLang === 'id' ? layout.nameId : layout.nameEn;
                const capacity = contentLang === 'id' ? layout.capacityId : layout.capacityEn;
                const detail = contentLang === 'id' ? layout.detailId : layout.detailEn;
                return (
                  <div
                    key={layout.key}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4 shadow-2xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                          {layout.key}
                        </span>
                        <Badge
                          variant="outline"
                          className="border-slate-200 bg-white font-mono text-[10px] text-slate-700"
                        >
                          <Users className="mr-1 h-3 w-3 text-slate-500" />
                          {capacity}
                        </Badge>
                      </div>
                      <h3 className="font-serif text-sm font-semibold text-slate-900">
                        {name}
                      </h3>
                      <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {detail}
                      </p>
                    </div>

                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => openEditLayout(idx)}
                      className="mt-3.5 w-full gap-1 border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Pencil className="h-3 w-3" />
                      {isId ? 'Edit Tata Ruang' : 'Edit Layout'}
                    </Button>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              disabled={savingProfile}
              className="gap-1.5 bg-[var(--brand-accent)] text-white hover:opacity-90"
            >
              <Save className="h-4 w-4" />
              {savingProfile
                ? '...'
                : isId
                  ? 'Simpan Profil Ballroom'
                  : 'Save Ballroom Profile'}
            </Button>
          </div>
        </form>
      )}

      {/* SUBTAB 2: PACKAGES */}
      {subTab === 'packages' && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">
              {isId ? 'Paket Acara & Menginap Ballroom' : 'Ballroom Event Packages'}
            </h2>
            <Button
              type="button"
              size="sm"
              onClick={openCreatePackage}
              className="gap-1.5 bg-[var(--brand-accent)] text-white hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              {isId ? 'Tambah Paket' : 'Add Package'}
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className={cn(
                  'flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4',
                  !pkg.isActive && 'opacity-65',
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="bg-white text-[10px]">
                      {isId ? pkg.badgeId || pkg.eventType : pkg.badgeEn || pkg.eventType}
                    </Badge>
                    <span className="font-mono text-[10px] text-slate-500">
                      #{pkg.sortOrder}
                    </span>
                  </div>
                  <h3 className="font-serif text-base font-semibold text-slate-900">
                    {isId ? pkg.titleId : pkg.titleEn}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {isId ? pkg.subtitleId : pkg.subtitleEn}
                  </p>
                  <ul className="space-y-1 border-t border-slate-200 pt-2 text-xs text-slate-700">
                    {(isId ? pkg.inclusionsId : pkg.inclusionsEn).map((line, i) => (
                      <li key={i}>• {line}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => void togglePackageActive(pkg)}
                    className="gap-1 bg-white"
                  >
                    {pkg.isActive ? (
                      <>
                        <Eye className="h-3 w-3 text-emerald-700" />
                        {isId ? 'Aktif' : 'Active'}
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3 w-3 text-slate-500" />
                        {isId ? 'Nonaktif' : 'Hidden'}
                      </>
                    )}
                  </Button>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="outline"
                      onClick={() => openEditPackage(pkg)}
                      className="bg-white"
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="outline"
                      onClick={() => void deletePackage(pkg)}
                      className="bg-white text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SUBTAB 3: INQUIRIES */}
      {subTab === 'inquiries' && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            {isId
              ? 'Daftar Permintaan Ketersediaan Ballroom'
              : 'Incoming Ballroom Inquiries & Event Dates'}
          </h2>

          {inquiries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              {isId
                ? 'Belum ada permintaan acara dari situs publik.'
                : 'No ballroom inquiries submitted yet.'}
            </div>
          ) : (
            <div className="space-y-3">
              {inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {inq.contactName}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn('font-mono text-[10px]', INQUIRY_STATUS_CLASS[inq.status])}
                      >
                        {inq.status}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {inq.eventType}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {inq.preferredDate}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {inq.guestCount}
                      </span>
                      <span>WA: {inq.whatsappNumber}</span>
                    </div>
                    {inq.notes && (
                      <p className="text-xs text-slate-600">{inq.notes}</p>
                    )}
                  </div>

                  <select
                    disabled={updatingInquiryId === inq.id}
                    value={inq.status}
                    onChange={(e) =>
                      void updateInquiryStatus(
                        inq.id,
                        e.target.value as BallroomInquiryDto['status'],
                      )
                    }
                    className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800"
                  >
                    <option value="NEW">NEW</option>
                    <option value="CONTACTED">CONTACTED</option>
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Package Add/Edit Modal */}
      <Dialog open={pkgModalOpen} onOpenChange={setPkgModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {pkgForm.id > 0
                ? isId
                  ? 'Edit Paket Ballroom'
                  : 'Edit Ballroom Package'
                : isId
                  ? 'Tambah Paket Ballroom'
                  : 'Add Ballroom Package'}
            </DialogTitle>
            <DialogDescription>
              {isId
                ? 'Isi detail paket acara dalam Bahasa Indonesia dan Inggris.'
                : 'Configure package details in Indonesian and English.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSavePackage(e)} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Slug</Label>
                <Input
                  required
                  value={pkgForm.slug}
                  placeholder="wedding-package"
                  onChange={(e) =>
                    setPkgForm({ ...pkgForm, slug: e.target.value })
                  }
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Event Type</Label>
                <select
                  value={pkgForm.eventType}
                  onChange={(e) =>
                    setPkgForm({ ...pkgForm, eventType: e.target.value })
                  }
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value="Wedding">Wedding</option>
                  <option value="Seminar / Corporate">Seminar / Corporate</option>
                  <option value="Reunion / Gathering">Reunion / Gathering</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Badge (ID)"
                value={pkgForm.badgeId}
                onChange={(e) => setPkgForm({ ...pkgForm, badgeId: e.target.value })}
              />
              <Input
                placeholder="Badge (EN)"
                value={pkgForm.badgeEn}
                onChange={(e) => setPkgForm({ ...pkgForm, badgeEn: e.target.value })}
              />
              <Input
                required
                placeholder="Judul Paket (ID)"
                value={pkgForm.titleId}
                onChange={(e) => setPkgForm({ ...pkgForm, titleId: e.target.value })}
              />
              <Input
                required
                placeholder="Package Title (EN)"
                value={pkgForm.titleEn}
                onChange={(e) => setPkgForm({ ...pkgForm, titleEn: e.target.value })}
              />
              <Input
                placeholder="Subjudul (ID)"
                value={pkgForm.subtitleId}
                onChange={(e) =>
                  setPkgForm({ ...pkgForm, subtitleId: e.target.value })
                }
              />
              <Input
                placeholder="Subtitle (EN)"
                value={pkgForm.subtitleEn}
                onChange={(e) =>
                  setPkgForm({ ...pkgForm, subtitleEn: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Fitur Paket (ID, 1 per baris)</Label>
                <textarea
                  rows={4}
                  value={pkgForm.inclusionsIdText}
                  onChange={(e) =>
                    setPkgForm({ ...pkgForm, inclusionsIdText: e.target.value })
                  }
                  className="w-full rounded-md border border-slate-200 p-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Inclusions (EN, 1 per line)</Label>
                <textarea
                  rows={4}
                  value={pkgForm.inclusionsEnText}
                  onChange={(e) =>
                    setPkgForm({ ...pkgForm, inclusionsEnText: e.target.value })
                  }
                  className="w-full rounded-md border border-slate-200 p-2 text-xs"
                />
              </div>
            </div>

            {pkgError && (
              <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {pkgError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPkgModalOpen(false)}
              >
                {isId ? 'Batal' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={savingPkg}
                className="bg-[var(--brand-accent)] text-white hover:opacity-90"
              >
                {savingPkg ? '...' : isId ? 'Simpan' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Slot Edit Modal */}
      <Dialog open={slotModalOpen} onOpenChange={setSlotModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {isId
                ? `Edit Foto Galeri (Slot #${(editingSlotIdx ?? 0) + 1})`
                : `Edit Gallery Photo (Slot #${(editingSlotIdx ?? 0) + 1})`}
            </DialogTitle>
            <DialogDescription>
              {isId
                ? 'Unggah foto baru dan sesuaikan judul & keterangan untuk kedua bahasa.'
                : 'Upload a new photo and configure title & caption in both languages.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveSlot} className="space-y-4">
            <div className="space-y-2">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 bg-stone-100">
                {slotForm.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={slotForm.url} alt="Slot preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                    No photo uploaded
                  </div>
                )}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                <ImagePlus className="h-3.5 w-3.5" />
                {uploadingSlot === editingSlotIdx
                  ? 'Uploading...'
                  : isId
                    ? 'Ganti / Unggah Foto'
                    : 'Change / Upload Photo'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && editingSlotIdx !== null) {
                      setUploadingSlot(editingSlotIdx);
                      void (async () => {
                        try {
                          const fd = new FormData();
                          fd.append('file', file);
                          const res = await fetch('/api/pms/upload', { method: 'POST', body: fd });
                          const json = await res.json();
                          if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
                          setSlotForm((prev) => ({ ...prev, url: json.url as string }));
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Upload failed.');
                        } finally {
                          setUploadingSlot(null);
                        }
                      })();
                    }
                  }}
                />
              </label>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Judul Foto (Bahasa Indonesia)</Label>
                <Input
                  value={slotForm.titleId}
                  onChange={(e) => setSlotForm({ ...slotForm, titleId: e.target.value })}
                  placeholder="cth. Grand Aula Ballroom — Resepsi Pernikahan"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Keterangan / Subjudul (Bahasa Indonesia)</Label>
                <Input
                  value={slotForm.captionId}
                  onChange={(e) => setSlotForm({ ...slotForm, captionId: e.target.value })}
                  placeholder="cth. Aula Utama · Penataan Meja Bundar Resepsi"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Photo Title (English)</Label>
                <Input
                  value={slotForm.titleEn}
                  onChange={(e) => setSlotForm({ ...slotForm, titleEn: e.target.value })}
                  placeholder="e.g. Grand Aula Ballroom — Wedding Banquet"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Caption (English)</Label>
                <Input
                  value={slotForm.captionEn}
                  onChange={(e) => setSlotForm({ ...slotForm, captionEn: e.target.value })}
                  placeholder="e.g. Main Hall · Round-Table Reception Setup"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSlotModalOpen(false)}
              >
                {isId ? 'Batal' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                size="sm"
                className="bg-[var(--brand-accent)] text-white hover:opacity-90"
              >
                {isId ? 'Terapkan' : 'Apply'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Seating Layout Edit Modal */}
      <Dialog open={layoutModalOpen} onOpenChange={setLayoutModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {isId
                ? `Edit Tata Ruang (${layoutForm.key.toUpperCase()})`
                : `Edit Seating Layout (${layoutForm.key.toUpperCase()})`}
            </DialogTitle>
            <DialogDescription>
              {isId
                ? 'Sesuaikan nama, kapasitas tamu, dan deskripsi tata ruang.'
                : 'Configure layout name, guest capacity, and description.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveLayout} className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Nama Tata Ruang (Bahasa Indonesia)</Label>
              <Input
                value={layoutForm.nameId}
                onChange={(e) => setLayoutForm({ ...layoutForm, nameId: e.target.value })}
                placeholder="cth. Jamuan Pernikahan (Meja Bundar)"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Layout Name (English)</Label>
              <Input
                value={layoutForm.nameEn}
                onChange={(e) => setLayoutForm({ ...layoutForm, nameEn: e.target.value })}
                placeholder="e.g. Wedding Banquet (Round Table)"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Kapasitas (ID)</Label>
                <Input
                  value={layoutForm.capacityId}
                  onChange={(e) => setLayoutForm({ ...layoutForm, capacityId: e.target.value })}
                  placeholder="cth. Hingga 350 tamu"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Capacity (EN)</Label>
                <Input
                  value={layoutForm.capacityEn}
                  onChange={(e) => setLayoutForm({ ...layoutForm, capacityEn: e.target.value })}
                  placeholder="e.g. Up to 350 guests"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Deskripsi / Detail (Bahasa Indonesia)</Label>
              <textarea
                rows={3}
                value={layoutForm.detailId}
                onChange={(e) => setLayoutForm({ ...layoutForm, detailId: e.target.value })}
                placeholder="Deskripsi tata letak meja dan fasilitas..."
                className="w-full rounded-md border border-slate-200 p-2 text-xs text-slate-900 focus:border-[var(--brand-accent)] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Detail / Description (English)</Label>
              <textarea
                rows={3}
                value={layoutForm.detailEn}
                onChange={(e) => setLayoutForm({ ...layoutForm, detailEn: e.target.value })}
                placeholder="Table setup and stage details..."
                className="w-full rounded-md border border-slate-200 p-2 text-xs text-slate-900 focus:border-[var(--brand-accent)] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLayoutModalOpen(false)}
              >
                {isId ? 'Batal' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                size="sm"
                className="bg-[var(--brand-accent)] text-white hover:opacity-90"
              >
                {isId ? 'Terapkan' : 'Apply'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
