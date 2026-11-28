'use client';

import { useState } from 'react';
import { Calendar, ExternalLink, Sparkles, Users, X } from 'lucide-react';
import { getThemeTokens } from '@/lib/themes';
import type { ThemePreset } from '@/lib/themes';

interface BallroomInquiryModalProps {
  hotelName: string;
  phone: string;
  themePreset?: ThemePreset;
}

const EVENT_TYPES = [
  'Wedding Reception',
  'Family / Alumni Reunion',
  'Corporate Meeting / Seminar',
] as const;

export function BallroomInquiryModal({
  hotelName,
  phone,
  themePreset,
}: BallroomInquiryModalProps) {
  const [open, setOpen] = useState(false);
  const [eventType, setEventType] = useState<string>(EVENT_TYPES[0]);
  const [eventDate, setEventDate] = useState('');
  const [guestCount, setGuestCount] = useState(120);
  const [organizerName, setOrganizerName] = useState('');

  const tokens = getThemeTokens(themePreset);
  const digits = phone.replace(/[^0-9]/g, '');
  const waNumber = digits.startsWith('0') ? `62${digits.slice(1)}` : digits || '6281395343349';

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = [
      `Halo ${hotelName}, saya ingin menanyakan ketersediaan Aula / Ballroom.`,
      `Nama: ${organizerName}`,
      `Acara: ${eventType}`,
      `Tanggal: ${eventDate}`,
      `Estimasi Tamu: ${guestCount} orang`,
    ].join('\n');

    const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium transition ${tokens.primaryBtn}`}
      >
        <Sparkles className="h-4 w-4" />
        Inquire Ballroom & Events
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ballroom and Event Inquiry"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            className={`w-full max-w-md rounded-2xl border p-6 shadow-xl ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className={`text-base font-semibold ${tokens.textPrimary}`}>
                  Ballroom & Group Event Inquiry
                </h3>
                <p className={`mt-1 text-xs ${tokens.textSecondary}`}>
                  Send event details directly to {hotelName} reception via WhatsApp.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setOpen(false)}
                className={`rounded-md p-1 ${tokens.textSecondary} hover:opacity-75`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className={`block text-xs font-medium ${tokens.textSecondary}`}>
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={organizerName}
                  onChange={(e) => setOrganizerName(e.target.value)}
                  placeholder="Rina Wijaya"
                  className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none ${tokens.inputBorder} ${tokens.inputBg}`}
                />
              </div>

              <div>
                <label className={`block text-xs font-medium ${tokens.textSecondary}`}>
                  Event Type
                </label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none ${tokens.inputBorder} ${tokens.inputBg}`}
                >
                  {EVENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`flex items-center gap-1 text-xs font-medium ${tokens.textSecondary}`}>
                    <Calendar className="h-3.5 w-3.5" />
                    Event Date
                  </label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className={`mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-xs focus:outline-none ${tokens.inputBorder} ${tokens.inputBg}`}
                  />
                </div>

                <div>
                  <label className={`flex items-center gap-1 text-xs font-medium ${tokens.textSecondary}`}>
                    <Users className="h-3.5 w-3.5" />
                    Guests
                  </label>
                  <input
                    type="number"
                    required
                    min={10}
                    max={1000}
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                    className={`mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-xs focus:outline-none ${tokens.inputBorder} ${tokens.inputBg}`}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${tokens.surfaceBorder} ${tokens.textSecondary}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium ${tokens.primaryBtn}`}
                >
                  Send via WhatsApp
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
