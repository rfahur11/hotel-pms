'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
} from 'lucide-react';
import { PmsNav } from '@/components/PmsNav';

const StaffAccountsSection = dynamic(
  () =>
    import('@/components/StaffAccountsSection').then(
      (m) => m.StaffAccountsSection
    ),
  { ssr: false }
);
const GoogleReviewsSettingsSection = dynamic(
  () =>
    import('@/components/GoogleReviewsSettingsSection').then(
      (m) => m.GoogleReviewsSettingsSection
    ),
  { ssr: false }
);
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/lib/i18n';
import { THEME_PRESETS, THEME_PRESET_MAP, type ThemePreset } from '@/lib/themes';
import { cn } from '@/lib/utils';
import { broadcastParadiseSync } from '@/lib/broadcast';

const PRESET_SWATCHES: Record<
  ThemePreset,
  { bg: string; primary: string; surface: string; defaultAccent: string }
> = {
  'classic-stone': {
    bg: '#FAFAF9',
    primary: '#1C1917',
    surface: '#E7E5E4',
    defaultAccent: '#1C1917',
  },
  'tropical-resort': {
    bg: '#FAF8F5',
    primary: '#163F34',
    surface: '#E5DDD0',
    defaultAccent: '#163F34',
  },
  'urban-boutique': {
    bg: '#F8FAFC',
    primary: '#0F172A',
    surface: '#CBD5E1',
    defaultAccent: '#0F172A',
  },
};

export default function PmsSettingsPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [hotelName, setHotelName] = useState('');
  const [tagline, setTagline] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [themePreset, setThemePreset] = useState<ThemePreset>('tropical-resort');
  const [accentColor, setAccentColor] = useState('#163F34');
  const [arrivalCutoffTime, setArrivalCutoffTime] = useState('18:00');
  const [checkInTime, setCheckInTime] = useState('14:00');
  const [checkOutTime, setCheckOutTime] = useState('12:00');
  const [googlePlaceId, setGooglePlaceId] = useState('');
  const [googleReviewUrl, setGoogleReviewUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/pms/settings', { cache: 'no-store' });
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
        const s = json.settings;
        setHotelName(s.hotelName ?? '');
        setTagline(s.tagline ?? '');
        setAddress(s.address ?? '');
        setPhone(s.phone ?? '');
        setEmail(s.email ?? '');
        setThemePreset(s.themePreset ?? 'tropical-resort');
        setAccentColor(s.accentColor ?? '#163F34');
        setArrivalCutoffTime(
          s.arrivalCutoffTime ??
            `${String(s.arrivalCutoffHour ?? 18).padStart(2, '0')}:00`,
        );
        setCheckInTime(s.checkInTime ?? '14:00');
        setCheckOutTime(s.checkOutTime ?? '12:00');
        setGooglePlaceId(s.googlePlaceId ?? '');
        setGoogleReviewUrl(s.googleReviewUrl ?? '');
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load settings.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function reloadSettings() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/pms/settings', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      const s = json.settings;
      setHotelName(s.hotelName ?? '');
      setTagline(s.tagline ?? '');
      setAddress(s.address ?? '');
      setPhone(s.phone ?? '');
      setEmail(s.email ?? '');
      setThemePreset(s.themePreset ?? 'tropical-resort');
      setAccentColor(s.accentColor ?? '#163F34');
      setArrivalCutoffTime(
        s.arrivalCutoffTime ??
          `${String(s.arrivalCutoffHour ?? 18).padStart(2, '0')}:00`,
      );
      setCheckInTime(s.checkInTime ?? '14:00');
      setCheckOutTime(s.checkOutTime ?? '12:00');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    const cutoffHour = Number(arrivalCutoffTime.split(':')[0]) || 18;
    try {
      const res = await fetch('/api/pms/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotelName,
          tagline,
          address,
          phone,
          email,
          themePreset,
          accentColor,
          arrivalCutoffHour: cutoffHour,
          arrivalCutoffTime,
          checkInTime,
          checkOutTime,
          googlePlaceId,
          googleReviewUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setSaveMessage(t.pmsSettings.savedMsg);
      broadcastParadiseSync('settings');
      router.refresh();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PmsNav />
      <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {t.pmsSettings.title}
            </h1>
            <p className="text-xs text-slate-600">{t.pmsSettings.subtitle}</p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void reloadSettings()}
              className="gap-1.5 border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t.pmsSettings.refresh}
            </Button>
            <Button
              type="submit"
              form="pms-settings-form"
              size="sm"
              disabled={saving || loading}
              className="gap-1.5 bg-[var(--brand-accent)] text-white hover:opacity-90"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {t.pmsSettings.saveBtn}
            </Button>
          </div>
        </div>

        {loading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-5">
            <div className="flex items-center gap-2.5 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void reloadSettings()}
              className="border-rose-300 bg-white text-rose-800 hover:bg-rose-100"
            >
              {t.pmsSettings.retry}
            </Button>
          </div>
        )}

        {!loading && !error && (
          <form id="pms-settings-form" onSubmit={handleSubmit} className="space-y-6">
            {saveMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                <span>{saveMessage}</span>
              </div>
            )}

            {saveError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-900">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-700" />
                <span>{saveError}</span>
              </div>
            )}

            {/* Card 1: Hotel Identity & Contact Details */}
            <Card className="border-slate-200 bg-white shadow-2xs">
              <CardHeader className="border-b border-slate-100 pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Building2 className="h-4 w-4 text-emerald-700" />
                  {t.pmsSettings.card1Title}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 pt-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="set-name">{t.pmsSettings.hotelName}</Label>
                  <Input
                    id="set-name"
                    required
                    value={hotelName}
                    onChange={(e) => setHotelName(e.target.value)}
                    placeholder="Hotel Paradise Sidareja"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-tagline">{t.pmsSettings.heroTagline}</Label>
                  <Input
                    id="set-tagline"
                    required
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Comfort Stay & Event Ballroom in the Heart of Sidareja"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-phone">{t.pmsSettings.whatsappNumber}</Label>
                  <Input
                    id="set-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+62 813-9534-3349"
                    className="font-mono text-xs"
                  />
                  <p className="text-[11px] text-slate-600">
                    {t.pmsSettings.whatsappHelper}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-email">{t.pmsSettings.contactEmail}</Label>
                  <Input
                    id="set-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="reservasi@hotelparadisesidareja.com"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="set-address">{t.pmsSettings.fullAddress}</Label>
                  <Input
                    id="set-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Jl. Jenderal Ahmad Yani No. 63, Sidareja, Cilacap, Jawa Tengah 53261"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-place-id">Google Place ID</Label>
                  <Input
                    id="set-place-id"
                    value={googlePlaceId}
                    onChange={(e) => setGooglePlaceId(e.target.value)}
                    placeholder="ChIJ..."
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-review-url">Google Review Link</Label>
                  <Input
                    id="set-review-url"
                    type="url"
                    value={googleReviewUrl}
                    onChange={(e) => setGoogleReviewUrl(e.target.value)}
                    placeholder="https://g.page/r/.../review"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Booking & Check-in Policies */}
            <Card className="border-slate-200 bg-white shadow-2xs">
              <CardHeader className="border-b border-slate-100 pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Clock className="h-4 w-4 text-emerald-700" />
                  {t.pmsSettings.card2Title}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 pt-5 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="set-cutoff">{t.pmsSettings.cutoffLabel}</Label>
                  <div className="flex items-center">
                    <Input
                      id="set-cutoff"
                      type="time"
                      required
                      value={arrivalCutoffTime}
                      onChange={(e) => setArrivalCutoffTime(e.target.value)}
                      className="rounded-r-none font-mono text-xs"
                    />
                    <span className="inline-flex h-9 items-center rounded-r-md border border-l-0 border-input bg-slate-100 px-2.5 font-mono text-[11px] font-semibold text-slate-700">
                      WIB
                    </span>
                  </div>
                  <p className="text-[11px] leading-4 text-slate-600">
                    {t.pmsSettings.cutoffHelper}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-checkin">{t.pmsSettings.checkInLabel}</Label>
                  <div className="flex items-center">
                    <Input
                      id="set-checkin"
                      type="time"
                      required
                      value={checkInTime}
                      onChange={(e) => setCheckInTime(e.target.value)}
                      className="rounded-r-none font-mono text-xs"
                    />
                    <span className="inline-flex h-9 items-center rounded-r-md border border-l-0 border-input bg-slate-100 px-2.5 font-mono text-[11px] font-semibold text-slate-700">
                      WIB
                    </span>
                  </div>
                  <p className="text-[11px] leading-4 text-slate-600">
                    {t.pmsSettings.checkInHelper}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-checkout">{t.pmsSettings.checkOutLabel}</Label>
                  <div className="flex items-center">
                    <Input
                      id="set-checkout"
                      type="time"
                      required
                      value={checkOutTime}
                      onChange={(e) => setCheckOutTime(e.target.value)}
                      className="rounded-r-none font-mono text-xs"
                    />
                    <span className="inline-flex h-9 items-center rounded-r-md border border-l-0 border-input bg-slate-100 px-2.5 font-mono text-[11px] font-semibold text-slate-700">
                      WIB
                    </span>
                  </div>
                  <p className="text-[11px] leading-4 text-slate-600">
                    {t.pmsSettings.checkOutHelper}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Card 3: Storefront Appearance & Theme Preset */}
            <Card className="border-slate-200 bg-white shadow-2xs">
              <CardHeader className="border-b border-slate-100 pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Palette className="h-4 w-4 text-emerald-700" />
                  {t.pmsSettings.card3Title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {THEME_PRESETS.map((presetKey) => {
                    const tokens = THEME_PRESET_MAP[presetKey];
                    const swatch = PRESET_SWATCHES[presetKey];
                    const active = themePreset === presetKey;
                    return (
                      <button
                        key={presetKey}
                        type="button"
                        onClick={() => setThemePreset(presetKey)}
                        className={cn(
                          'flex flex-col justify-between rounded-xl border p-4 text-left transition',
                          active
                            ? 'border-[var(--brand-accent)] bg-[var(--brand-accent)]/5 ring-2 ring-[var(--brand-accent)]/25'
                            : 'border-slate-200 bg-white hover:border-slate-300',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {tokens.label}
                          </span>
                          <div className="flex items-center -space-x-1.5">
                            <span
                              className="h-4 w-4 rounded-full border border-slate-300"
                              style={{ backgroundColor: swatch.bg }}
                            />
                            <span
                              className="h-4 w-4 rounded-full border border-white"
                              style={{ backgroundColor: swatch.primary }}
                            />
                            <span
                              className="h-4 w-4 rounded-full border border-slate-300"
                              style={{ backgroundColor: swatch.surface }}
                            />
                          </div>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">
                          {t.pmsSettings.presetDescriptions[presetKey]}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-accent-hex">{t.pmsSettings.accentHex}</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label="Pick accent color"
                        value={/^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : '#163F34'}
                        onChange={(e) => setAccentColor(e.target.value)}
                        className="h-9 w-11 cursor-pointer rounded-md border border-slate-300 bg-white p-0.5"
                      />
                      <Input
                        id="set-accent-hex"
                        value={accentColor}
                        onChange={(e) => setAccentColor(e.target.value)}
                        pattern="^#[0-9a-fA-F]{6}$"
                        placeholder="#163F34"
                        className="w-32 font-mono text-xs"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setAccentColor(PRESET_SWATCHES[themePreset].defaultAccent)
                        }
                        className="gap-1.5 text-xs text-slate-700"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {t.pmsSettings.resetPreset}
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </form>
        )}

        <StaffAccountsSection />
        <GoogleReviewsSettingsSection />
      </main>
    </div>
  );
}
