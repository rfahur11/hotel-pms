'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, History, Search } from 'lucide-react';
import { PublicHeader } from '@/components/PublicHeader';
import {
  getRecentBookings,
  useLanguage,
  type RecentBookingEntry,
} from '@/lib/i18n';

export default function BookingLookupPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [code, setCode] = useState('');
  const [contact, setContact] = useState('');
  const [recent, setRecent] = useState<RecentBookingEntry[]>([]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setRecent(getRecentBookings());
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    router.push(
      `/booking/${encodeURIComponent(code.trim().toUpperCase())}?contact=${encodeURIComponent(
        contact.trim(),
      )}`,
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#133C2D]">
      <PublicHeader />
      <main className="mx-auto max-w-md space-y-4 px-4 py-12 sm:px-6 sm:py-14">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-2xs"
        >
          <div>
            <h1 className="font-serif text-2xl font-semibold text-[#133C2D]">
              {t.bookingLookup.title}
            </h1>
            <p className="mt-1 text-xs leading-5 text-[#5C6660]">
              {t.bookingLookup.subtitle}
            </p>
          </div>

          <div>
            <label
              htmlFor="lookup-code"
              className="block text-xs font-medium text-[#133C2D]"
            >
              {t.bookingLookup.codeLabel}
            </label>
            <input
              id="lookup-code"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="HTL-20261201-ABCD"
              className="mt-1.5 w-full rounded-lg border border-[#D6CFC0] bg-white px-3 py-2 font-mono text-sm uppercase focus:border-[#133C2D] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="lookup-contact"
              className="block text-xs font-medium text-[#133C2D]"
            >
              {t.bookingLookup.contactLabel}
            </label>
            <input
              id="lookup-contact"
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="budi@example.com"
              className="mt-1.5 w-full rounded-lg border border-[#D6CFC0] bg-white px-3 py-2 text-sm focus:border-[#133C2D] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#133C2D] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#0F3024]"
          >
            <Search className="h-4 w-4" />
            {t.bookingLookup.submitBtn}
          </button>
        </form>

        {recent.length > 0 && (
          <div className="rounded-2xl border border-[#E6E1D6] bg-[#FAF8F4] p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#5C6660]">
              <History className="h-3.5 w-3.5 text-[#133C2D]" />
              {t.bookingLookup.recentLabel}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {recent.map((item) => (
                <Link
                  key={item.code}
                  href={`/booking/${encodeURIComponent(item.code)}?contact=${encodeURIComponent(item.contact)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC0] bg-white px-3 py-1.5 font-mono text-xs font-semibold text-[#133C2D] transition hover:border-[#133C2D] hover:bg-[#E8F1EC]"
                >
                  {item.code}
                  <ArrowRight className="h-3 w-3" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
