'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Star,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { broadcastParadiseSync } from '@/lib/broadcast';
import { useLanguage } from '@/lib/i18n';

interface CuratedReviewRow {
  id: number;
  roomTypeId: number | null;
  bookingId: number | null;
  guestName: string;
  rating: number;
  commentId: string;
  commentEn: string;
  visitDate: string;
  source: 'GOOGLE' | 'DIRECT' | 'DIRECT_STAY';
  isApproved: boolean;
  isFeatured: boolean;
}

interface RoomTypeOption {
  id: number;
  name: string;
}

interface SyncSummary {
  googlePlaceId: string;
  googleReviewUrl: string;
  googleRating: number;
  googleTotalReviews: number;
  lastSyncedAt: string | null;
  cachedGoogleReviews: Array<{ authorName: string; rating: number }>;
}

export function GoogleReviewsSettingsSection() {
  const { locale } = useLanguage();
  const isId = locale === 'id';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [summary, setSummary] = useState<SyncSummary | null>(null);
  const [reviews, setReviews] = useState<CuratedReviewRow[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomTypeOption[]>([]);
  const [syncing, setSyncing] = useState(false);

  // Add curated review modal
  const [modalOpen, setModalOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [rating, setRating] = useState('5');
  const [visitDate, setVisitDate] = useState('Nov 2026');
  const [source, setSource] = useState<'GOOGLE' | 'DIRECT'>('GOOGLE');
  const [modalRoomTypeId, setModalRoomTypeId] = useState<string>('ALL');
  const [commentId, setCommentId] = useState('');
  const [commentEn, setCommentEn] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch('/api/pms/reviews', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setSummary(json.summary ?? null);
      setReviews(json.reviews ?? []);
      setRoomTypes(json.roomTypes ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isId
          ? 'Gagal memuat data ulasan.'
          : 'Failed to load reviews.'
      );
    } finally {
      setLoading(false);
    }
  }, [isId]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/pms/reviews', { cache: 'no-store' });
        if (cancelled) return;
        const json = await res.json();
        if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
        setSummary(json.summary ?? null);
        setReviews(json.reviews ?? []);
        setRoomTypes(json.roomTypes ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : isId
              ? 'Gagal memuat data ulasan.'
              : 'Failed to load reviews.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isId]);

  async function handleSyncNow() {
    setSyncing(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/reviews/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);

      if (json.reason === 'MISSING_CONFIG') {
        setNotice(
          isId
            ? 'GOOGLE_PLACES_API_KEY atau Google Place ID belum diisi. Menampilkan ulasan kurasi lokal.'
            : 'GOOGLE_PLACES_API_KEY or Google Place ID is not set. Serving curated local reviews.'
        );
      } else if (json.synced) {
        setNotice(
          isId
            ? `Sinkronisasi Google Places berhasil (${json.reviewsCount} ulasan, rating ${json.googleRating}).`
            : `Synced ${json.reviewsCount} Google reviews (rating ${json.googleRating}).`
        );
      } else {
        setNotice(
          isId
            ? 'Cache Google Reviews masih baru (< 24 jam).'
            : 'Google Reviews cache is still fresh (< 24h).'
        );
      }
      broadcastParadiseSync('settings');
      await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncing(false);
    }
  }

  async function handleCreateReview(e: React.FormEvent) {
    e.preventDefault();
    setSavingReview(true);
    setFormError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/pms/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomTypeId: modalRoomTypeId === 'ALL' ? null : Number(modalRoomTypeId),
          guestName,
          rating: Number(rating),
          visitDate,
          source,
          commentId,
          commentEn,
          isApproved: true,
          isFeatured: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setModalOpen(false);
      setGuestName('');
      setRating('5');
      setModalRoomTypeId('ALL');
      setCommentId('');
      setCommentEn('');
      setNotice(
        isId ? 'Ulasan tamu ditambahkan.' : 'Guest review added.'
      );
      broadcastParadiseSync('settings');
      await loadReviews();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save review.');
    } finally {
      setSavingReview(false);
    }
  }

  async function handleToggleApproved(r: CuratedReviewRow) {
    setError(null);
    const nextApproved = !r.isApproved;
    try {
      const res = await fetch(`/api/pms/reviews/${r.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isApproved: nextApproved,
          isFeatured: nextApproved ? true : r.isFeatured,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setReviews((prev) =>
        prev.map((item) =>
          item.id === r.id
            ? {
                ...item,
                isApproved: nextApproved,
                isFeatured: nextApproved ? true : item.isFeatured,
              }
            : item
        )
      );
      broadcastParadiseSync('settings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function handleAssignRoomType(
    r: CuratedReviewRow,
    nextRoomTypeId: number | null
  ) {
    setError(null);
    try {
      const res = await fetch(`/api/pms/reviews/${r.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomTypeId: nextRoomTypeId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setReviews((prev) =>
        prev.map((item) =>
          item.id === r.id ? { ...item, roomTypeId: nextRoomTypeId } : item
        )
      );
      broadcastParadiseSync('settings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Room assignment failed.');
    }
  }

  async function handleToggleFeatured(r: CuratedReviewRow) {
    setError(null);
    try {
      const res = await fetch(`/api/pms/reviews/${r.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFeatured: !r.isFeatured }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setReviews((prev) =>
        prev.map((item) =>
          item.id === r.id ? { ...item, isFeatured: !r.isFeatured } : item
        )
      );
      broadcastParadiseSync('settings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function handleDeleteReview(id: number) {
    if (
      !window.confirm(
        isId ? 'Hapus ulasan tamu ini?' : 'Delete this guest review?'
      )
    ) {
      return;
    }
    setError(null);
    try {
      const res = await fetch(`/api/pms/reviews/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setReviews((prev) => prev.filter((item) => item.id !== id));
      broadcastParadiseSync('settings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  return (
    <Card className="mt-6 border-slate-200 bg-white shadow-sm">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base text-slate-900">
              <Star className="h-4 w-4 text-amber-500" />
              {isId
                ? '5. Google Reviews & Ulasan Tamu'
                : '5. Google Reviews & Guest Testimonials'}
            </CardTitle>
            <p className="mt-1 text-xs text-slate-500">
              {isId
                ? 'Cache ulasan Google Places (24 jam) dan kelola ulasan tamu terkurasi untuk halaman utama.'
                : '24h cached Google Places sync and curated guest testimonials for the public homepage.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={syncing}
              onClick={() => void handleSyncNow()}
              className="gap-1.5"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
              />
              {isId ? 'Sinkronkan Sekarang' : 'Sync Now'}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setFormError(null);
                setModalOpen(true);
              }}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              {isId ? 'Tambah Ulasan' : 'Add Review'}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {summary && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <span className="text-slate-500">
                  {isId ? 'Rating Google:' : 'Google Rating:'}{' '}
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  {summary.googleRating.toFixed(1)} / 5.0
                </span>
              </div>
              <div>
                <span className="text-slate-500">
                  {isId ? 'Total Ulasan:' : 'Total Reviews:'}{' '}
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  {summary.googleTotalReviews}
                </span>
              </div>
              <div>
                <span className="text-slate-500">
                  {isId ? 'Cache Google:' : 'Cached Google:'}{' '}
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  {summary.cachedGoogleReviews.length}
                </span>
              </div>
            </div>
            <div className="text-[11px] text-slate-500">
              {summary.lastSyncedAt
                ? `${isId ? 'Terakhir sinkron:' : 'Last synced:'} ${new Date(
                    summary.lastSyncedAt
                  ).toLocaleString()}`
                : isId
                ? 'Belum pernah sinkron API'
                : 'Not synced via API yet'}
            </div>
          </div>
        )}

        {notice && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void loadReviews()}
              className="h-7 border-rose-300 bg-white text-xs text-rose-800 hover:bg-rose-100"
            >
              {isId ? 'Coba Lagi' : 'Retry'}
            </Button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{isId ? 'Memuat ulasan...' : 'Loading reviews...'}</span>
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            {isId
              ? 'Belum ada ulasan tamu terkurasi.'
              : 'No curated guest reviews yet.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {r.guestName}
                    </span>
                    <Badge
                      variant="outline"
                      className="border-amber-200 bg-amber-50 font-mono text-[11px] text-amber-800"
                    >
                      {r.rating}.0 ★
                    </Badge>
                    <Badge
                      variant="outline"
                      className="border-slate-200 bg-slate-50 text-[11px] text-slate-700"
                    >
                      {r.source}
                    </Badge>
                    {!r.isApproved && (
                      <Badge
                        variant="outline"
                        className="border-amber-300 bg-amber-50 text-[11px] text-amber-800"
                      >
                        {isId ? 'Menunggu Verifikasi' : 'Pending'}
                      </Badge>
                    )}
                    <span className="text-[11px] text-slate-500">
                      {r.visitDate}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {isId ? r.commentId : r.commentEn || r.commentId}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    aria-label={isId ? 'Tetapkan kamar' : 'Assign room type'}
                    value={r.roomTypeId ? String(r.roomTypeId) : ''}
                    onChange={(e) =>
                      void handleAssignRoomType(
                        r,
                        e.target.value ? Number(e.target.value) : null
                      )
                    }
                    className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700"
                  >
                    <option value="">
                      {isId ? 'Semua Kamar' : 'All Rooms'}
                    </option>
                    {roomTypes.map((rt) => (
                      <option key={rt.id} value={rt.id}>
                        {rt.name}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleToggleApproved(r)}
                    className={
                      r.isApproved
                        ? 'h-8 gap-1 border-emerald-200 bg-emerald-50 text-xs text-emerald-800 hover:bg-emerald-100'
                        : 'h-8 gap-1 border-amber-300 bg-amber-50 text-xs text-amber-800 hover:bg-amber-100'
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {r.isApproved
                      ? isId
                        ? 'Disetujui'
                        : 'Approved'
                      : isId
                        ? 'Setujui'
                        : 'Approve'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleToggleFeatured(r)}
                    className="h-8 gap-1 text-xs"
                  >
                    {r.isFeatured ? (
                      <>
                        <Eye className="h-3.5 w-3.5 text-emerald-600" />
                        {isId ? 'Tampil' : 'Shown'}
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                        {isId ? 'Tersembunyi' : 'Hidden'}
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleDeleteReview(r.id)}
                    className="h-8 border-rose-200 text-rose-700 hover:bg-rose-50"
                    aria-label="Delete review"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {isId ? 'Tambah Ulasan Tamu' : 'Add Guest Review'}
            </DialogTitle>
            <DialogDescription>
              {isId
                ? 'Ulasan yang ditandai Tampil akan muncul di halaman utama.'
                : 'Featured reviews appear on the public homepage.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateReview} className="space-y-3.5">
            {formError && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rev-name">
                  {isId ? 'Nama Tamu' : 'Guest Name'}
                </Label>
                <Input
                  id="rev-name"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="cth. Budi Santoso"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rev-date">
                  {isId ? 'Bulan Kunjungan' : 'Visit Date'}
                </Label>
                <Input
                  id="rev-date"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  placeholder="Nov 2026"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rev-room-type">
                {isId ? 'Tipe Kamar' : 'Room Type'}
              </Label>
              <select
                id="rev-room-type"
                value={modalRoomTypeId}
                onChange={(e) => setModalRoomTypeId(e.target.value)}
                className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                <option value="ALL">
                  {isId ? 'Semua Kamar (Umum)' : 'All Rooms (General)'}
                </option>
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rev-rating">Rating</Label>
                <Select
                  value={rating}
                  onValueChange={(v) => {
                    if (v) setRating(v);
                  }}
                >
                  <SelectTrigger id="rev-rating">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5 / 5</SelectItem>
                    <SelectItem value="4">4 / 5</SelectItem>
                    <SelectItem value="3">3 / 5</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rev-source">
                  {isId ? 'Sumber' : 'Source'}
                </Label>
                <Select
                  value={source}
                  onValueChange={(v) => {
                    if (v) setSource(v as 'GOOGLE' | 'DIRECT');
                  }}
                >
                  <SelectTrigger id="rev-source">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GOOGLE">Google</SelectItem>
                    <SelectItem value="DIRECT">Direct</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rev-id">
                {isId ? 'Komentar (Bahasa Indonesia)' : 'Comment (Indonesian)'}
              </Label>
              <textarea
                id="rev-id"
                rows={2}
                required
                value={commentId}
                onChange={(e) => setCommentId(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rev-en">
                {isId ? 'Komentar (English, opsional)' : 'Comment (English, optional)'}
              </Label>
              <textarea
                id="rev-en"
                rows={2}
                value={commentEn}
                onChange={(e) => setCommentEn(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                {isId ? 'Batal' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={savingReview} className="gap-1.5">
                {savingReview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isId ? 'Simpan Ulasan' : 'Save Review'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
