'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { Building2, Menu, X } from 'lucide-react';
import { useLanguage, type Locale } from '@/lib/i18n';
import { getThemeTokens, type ThemePreset } from '@/lib/themes';
import { cn } from '@/lib/utils';

interface PublicHeaderProps {
  hotelName?: string;
  themePreset?: ThemePreset;
  transparentOverHero?: boolean;
}

function LanguagePill({
  locale,
  onChange,
  transparent = false,
}: {
  locale: Locale;
  onChange: (next: Locale) => void;
  transparent?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={cn(
        'inline-flex items-center rounded-full border p-0.5 text-[11px] font-semibold tracking-wide',
        transparent
          ? 'border-white/30 bg-white/10 text-white'
          : 'border-[#D6CFC0] bg-[#F5EFE6] text-[#133C2D]',
      )}
    >
      {(['id', 'en'] as const).map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => onChange(code)}
            className={cn(
              'rounded-full px-2 py-0.5 uppercase transition-colors',
              active
                ? transparent
                  ? 'bg-white text-[var(--brand-accent)]'
                  : 'bg-[var(--brand-accent)] text-[#F5EFE6]'
                : transparent
                  ? 'text-white/80 hover:text-white'
                  : 'text-[#5C6660] hover:text-[var(--brand-accent)]',
            )}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}

export function PublicHeader({
  hotelName,
  themePreset,
  transparentOverHero = false,
}: PublicHeaderProps) {
  const { locale, setLocale, t } = useLanguage();
  const [brandName, setBrandName] = useState(hotelName ?? 'Hotel Paradise Sidareja');
  const [preset, setPreset] = useState<ThemePreset>(themePreset ?? 'tropical-resort');
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!transparentOverHero) return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [transparentOverHero]);

  useEffect(() => {
    if (hotelName && themePreset) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/settings');
        if (!res.ok) return;
        const json = await res.json();
        if (cancelled || !json?.settings) return;
        if (!hotelName && json.settings.hotelName) {
          setBrandName(json.settings.hotelName);
        }
        if (!themePreset && json.settings.themePreset) {
          setPreset(json.settings.themePreset);
        }
      } catch {
        // Ignore non-critical header fetch error
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hotelName, themePreset]);

  const activeName = hotelName ?? brandName;
  const tokens = getThemeTokens(themePreset ?? preset);
  const isTransparent = transparentOverHero && !scrolled;

  const mobileLinks = [
    { href: '/rooms', label: t.nav.roomsSuites },
    { href: '/ballroom', label: t.nav.aulaBallroom },
    { href: '/#packages', label: t.nav.packages },
    { href: '/#location', label: t.nav.location },
    { href: '/booking/lookup', label: t.nav.myBooking },
  ];

  return (
    <header
      className={`${transparentOverHero ? 'fixed inset-x-0 top-0 z-40' : 'sticky top-0 z-40'
        } transition-colors duration-300 ${isTransparent
          ? 'border-b border-white/15 bg-black/25 text-white backdrop-blur-md'
          : `border-b ${tokens.headerBorder} ${tokens.headerBg} ${tokens.textPrimary}`
        }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6 sm:py-4">
        <Link
          href="/"
          className={`flex min-w-0 items-center gap-2 ${isTransparent ? 'text-white' : tokens.textPrimary
            }`}
        >
          <Building2 className="h-5 w-5 shrink-0" />
          <span className="truncate font-serif text-base font-semibold tracking-tight sm:text-lg">
            {activeName}
          </span>
        </Link>

        <nav
          className={`hidden items-center gap-6 text-xs font-medium tracking-wide uppercase md:flex ${isTransparent ? 'text-white/90' : tokens.textSecondary
            }`}
        >
          <Link href="/rooms" className="hover:opacity-75">
            {t.nav.rooms}
          </Link>
          <Link href="/ballroom" className="hover:opacity-75">
            {t.nav.ballroom}
          </Link>
          <Link href="/#packages" className="hover:opacity-75">
            {t.nav.packages}
          </Link>
          <Link href="/#location" className="hover:opacity-75">
            {t.nav.location}
          </Link>
          <Link href="/booking/lookup" className="hover:opacity-75">
            {t.nav.myBooking}
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="hidden sm:block">
            <LanguagePill
              locale={locale}
              onChange={setLocale}
              transparent={isTransparent}
            />
          </div>
          <Link
            href="/pms"
            className={`hidden rounded-md border px-2.5 py-1.5 text-xs font-medium lg:inline-flex ${isTransparent
              ? 'border-white/30 text-white hover:bg-white/10'
              : `${tokens.surfaceBorder} ${tokens.textSecondary} hover:opacity-80`
              }`}
          >
            {t.nav.staffPms}
          </Link>
          <Link
            href="/#book-now"
            className={`rounded-md px-3 py-1.5 text-[11px] font-semibold tracking-wide uppercase transition sm:px-3.5 sm:text-xs ${isTransparent
              ? 'bg-white text-stone-900 hover:bg-stone-100'
              : tokens.primaryBtn
              }`}
          >
            {t.nav.bookNow}
          </Link>
          <button
            type="button"
            aria-label={t.nav.openMenu}
            onClick={() => setMobileMenuOpen(true)}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition md:hidden ${isTransparent
              ? 'border-white/30 bg-white/10 text-white hover:bg-white/20'
              : `${tokens.surfaceBorder} ${tokens.textPrimary} hover:bg-stone-100`
              }`}
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile Navigation Slide-Over Drawer */}
      <DialogPrimitive.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
          <DialogPrimitive.Popup
            aria-label="Mobile navigation"
            className="fixed inset-y-0 right-0 z-50 flex h-full w-72 max-w-[85vw] flex-col justify-between border-l border-[#E6E1D6] bg-[#FAF8F4] p-6 text-[#133C2D] shadow-2xl outline-none data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#E6E1D6] pb-4">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[#133C2D]" />
                  <span className="font-serif text-base font-semibold">
                    {activeName}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={t.nav.closeMenu}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E6E1D6] bg-white text-[#133C2D] hover:bg-stone-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#E6E1D6] bg-white px-3 py-2">
                <span className="text-xs font-medium text-[#5C6660]">
                  {locale === 'id' ? 'Bahasa' : 'Language'}
                </span>
                <LanguagePill locale={locale} onChange={setLocale} />
              </div>

              <nav className="flex flex-col gap-1">
                {mobileLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#133C2D] transition hover:bg-[#E8F1EC]"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  href="/pms"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#5C6660] transition hover:bg-[#E8F1EC] hover:text-[#133C2D]"
                >
                  {t.nav.staffPms}
                </Link>
              </nav>
            </div>

            <div className="border-t border-[#E6E1D6] pt-4">
              <Link
                href="/#book-now"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center rounded-lg bg-[var(--brand-accent)] px-4 py-3 text-xs font-semibold tracking-wider text-white uppercase hover:opacity-90"
              >
                {t.nav.bookNow}
              </Link>
            </div>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </header>
  );
}
