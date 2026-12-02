import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import {
  Cormorant_Garamond,
  Geist_Mono,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';
import { LanguageProvider, type Locale } from '@/lib/i18n';
import { LiveSyncWatcher } from '@/components/LiveSyncWatcher';
import { getHotelSettings } from '@/services/settings';
import type { ThemePreset } from '@/lib/themes';

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const cormorant = Cormorant_Garamond({
  variable: '--font-serif',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
});

const geistMono = Geist_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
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
        <LanguageProvider initialLocale={initialLocale}>
          <LiveSyncWatcher />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
