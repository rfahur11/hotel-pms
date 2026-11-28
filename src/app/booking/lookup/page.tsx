'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { PublicHeader } from '@/components/PublicHeader';

export default function BookingLookupPage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [contact, setContact] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    router.push(
      `/booking/${encodeURIComponent(code.trim().toUpperCase())}?contact=${encodeURIComponent(
        contact.trim()
      )}`
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <PublicHeader />
      <main className="mx-auto max-w-md px-6 py-14">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"
        >
          <h1 className="text-xl font-semibold text-stone-900">Find Your Booking</h1>
          <p className="text-xs text-stone-500">
            Enter your booking code and the email or phone number used at checkout.
          </p>

          <div>
            <label className="block text-xs font-medium text-stone-700">
              Booking Code
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="HTL-20261201-ABCD"
              className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm uppercase focus:border-stone-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700">
              Email or Phone
            </label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="budi@example.com"
              className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-stone-900 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-stone-800"
          >
            <Search className="h-4 w-4" />
            Lookup Reservation
          </button>
        </form>
      </main>
    </div>
  );
}
