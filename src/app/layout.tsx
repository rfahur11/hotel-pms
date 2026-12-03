import { Suspense } from 'react';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import localFont from 'next/font/local';
import './globals.css';
import { LanguageProvider, type Locale } from '@/lib/i18n';
import { LiveSyncWatcher } from '@/components/LiveSyncWatcher';
import { TopNavProgress } from '@/components/TopNavProgress';
import { getHotelSettings } from '@/services/settings';
import type { ThemePreset } from '@/lib/themes';

const plusJakarta = localFont({
  src: '../fonts/plus-jakarta-sans-latin-wght-normal.woff2',
  variable: '--font-sans',
  weight: '400 700',
  display: 'swap',
});

const cormorant = localFont({
  src: '../fonts/cormorant-garamond-latin-wght-normal.woff2',
  variable: '--font-serif',
  weight: '500 700',
  display: 'swap',
});

const geistMono = localFont({
  src: '../fonts/geist-mono-latin-wght-normal.woff2',
  variable: '--font-mono',
  weight: '100 900',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Hotel Paradise Sidareja — Boutique Stay & Event Ballroom',
  description:
    'Comfort Stay & Event Ballroom in the Heart of Sidareja, Cilacap. Direct booking with instant online payment or pay-at-hotel.',
};

const PRESET_CSS_VARS: Record<ThemePreset, { bg: string; surface: string }> = {
  'classic-stone': { bg: '#FAFAF9', surface: '#FFFFFF' },
  'tropical-resort': { bg: '#FAF8F5', surface: '#FFFFFF' },
  'urban-boutique': { bg: '#09090B', surface: '#18181B' },
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const cookieStore = await cookies();
  const initialLocale: Locale =
    cookieStore.get('NEXT_LOCALE')?.value === 'en' ? 'en' : 'id';

  let accentHex = '#133C2D';
  let preset: ThemePreset = 'tropical-resort';

  try {
    const settings = await getHotelSettings();
    if (settings.accentColor) accentHex = settings.accentColor;
    if (settings.themePreset) preset = settings.themePreset;
  } catch {
    // Use default tokens if DB is not reachable during static build
  }

  const palette = PRESET_CSS_VARS[preset] ?? PRESET_CSS_VARS['tropical-resort'];
  const brandVars = {
    '--brand-accent': accentHex,
    '--brand-bg': palette.bg,
    '--brand-surface': palette.surface,
    '--primary': accentHex,
  } as React.CSSProperties;

  return (
    <html
      lang={initialLocale}
      style={brandVars}
      className={`${plusJakarta.variable} ${cormorant.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[var(--brand-bg)]">
        <Suspense fallback={null}>
          <TopNavProgress />
        </Suspense>
        <LanguageProvider initialLocale={initialLocale}>
          <LiveSyncWatcher />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
