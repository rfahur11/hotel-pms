import { getHotelSettings } from '@/services/settings';
import type { ThemePreset } from '@/lib/themes';

const PRESET_CSS_VARS: Record<ThemePreset, { bg: string; surface: string }> = {
  'classic-stone': { bg: '#FAFAF9', surface: '#FFFFFF' },
  'tropical-resort': { bg: '#FAF8F5', surface: '#FFFFFF' },
  'urban-boutique': { bg: '#09090B', surface: '#18181B' },
};

export default async function PmsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let accentHex = '#133C2D';
  let preset: ThemePreset = 'tropical-resort';

  try {
    const settings = await getHotelSettings();
    if (settings.accentColor) accentHex = settings.accentColor;
    if (settings.themePreset) preset = settings.themePreset;
  } catch {
    // Use default tokens if DB is unavailable during static build
  }

  const palette = PRESET_CSS_VARS[preset] ?? PRESET_CSS_VARS['tropical-resort'];
  const brandVars = {
    '--brand-accent': accentHex,
    '--brand-bg': palette.bg,
    '--brand-surface': palette.surface,
    '--primary': accentHex,
  } as React.CSSProperties;

  return (
    <div style={brandVars} className="min-h-screen">
      {children}
    </div>
  );
}
