'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Palette,
  RefreshCw,
  Save,
} from 'lucide-react';
import { PmsNav } from '@/components/PmsNav';
import { THEME_PRESETS, THEME_PRESET_MAP, type ThemePreset } from '@/lib/themes';

export default function PmsSettingsPage() {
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
  const [themePreset, setThemePreset] = useState<ThemePreset>('classic-stone');
  const [accentColor, setAccentColor] = useState('#1c1917');
  const [arrivalCutoffHour, setArrivalCutoffHour] = useState(18);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/pms/settings');
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
        const s = json.settings;
        setHotelName(s.hotelName ?? '');
        setTagline(s.tagline ?? '');
        setAddress(s.address ?? '');
        setPhone(s.phone ?? '');
        setEmail(s.email ?? '');
        setThemePreset(s.themePreset ?? 'classic-stone');
        setAccentColor(s.accentColor ?? '#1c1917');
        setArrivalCutoffHour(s.arrivalCutoffHour ?? 18);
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
      const res = await fetch('/api/pms/settings');
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      const s = json.settings;
      setHotelName(s.hotelName ?? '');
      setTagline(s.tagline ?? '');
      setAddress(s.address ?? '');
      setPhone(s.phone ?? '');
      setEmail(s.email ?? '');
      setThemePreset(s.themePreset ?? 'classic-stone');
      setAccentColor(s.accentColor ?? '#1c1917');
      setArrivalCutoffHour(s.arrivalCutoffHour ?? 18);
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
          arrivalCutoffHour: Number(arrivalCutoffHour),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.message ?? `Failed with HTTP ${res.status}`);
      }
      setSaveMessage('Hotel branding and theme updated.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <PmsNav />
      <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
        <div>
          <h1 className="text-xl font-semibold">Hotel Branding & Theme Settings</h1>
          <p className="text-xs text-stone-500">
            Admin only. Controls public storefront identity, theme preset, and pay-at-hotel cutoff.
          </p>
        </div>

        {loading && (
          <div className="h-72 animate-pulse rounded-xl border border-stone-200 bg-white" />
        )}

        {!loading && error && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void reloadSettings()}
              className="inline-flex items-center gap-1 rounded border border-red-300 bg-white px-3 py-1 font-medium"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-xl border border-stone-200 bg-white p-6"
          >
            {saveError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            {saveMessage && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{saveMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Hotel Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={hotelName}
                  onChange={(e) => setHotelName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Pay-at-Hotel Cutoff Hour (0–23 WIB)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  max={23}
                  value={arrivalCutoffHour}
                  onChange={(e) => setArrivalCutoffHour(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700">
                Hero Tagline
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Contact Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Accent Hex
                </label>
                <input
                  type="text"
                  required
                  pattern="^#[0-9a-fA-F]{6}$"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700">
                Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-stone-700">
                <Palette className="h-3.5 w-3.5" />
                Public Storefront Theme Preset
              </label>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {THEME_PRESETS.map((preset) => {
                  const meta = THEME_PRESET_MAP[preset];
                  const active = themePreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setThemePreset(preset)}
                      className={`rounded-lg border p-3.5 text-left transition ${
                        active
                          ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900'
                          : 'border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <p className="text-xs font-semibold text-stone-900">
                        {meta.label}
                      </p>
                      <p className="mt-1 text-[11px] text-stone-600">
                        {meta.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end border-t border-stone-100 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save Settings
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
