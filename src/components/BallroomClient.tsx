'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Car,
  Check,
  CheckCircle2,
  ChevronRight,
  Compass,
  Maximize2,
  Mic2,
  MoveVertical,
  Send,
  Users,
  Wifi,
} from 'lucide-react';
import { PublicHeader } from '@/components/PublicHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { buildBallroomWhatsAppMessage, useLanguage } from '@/lib/i18n';
import { getThemeTokens, type ThemePreset } from '@/lib/themes';
import { cn } from '@/lib/utils';

type EventTypeOption =
  | 'Wedding'
  | 'Seminar / Corporate'
  | 'Reunion / Gathering'
  | 'Other';

interface BallroomPackage {
  id: string;
  name: string;
  eventType: EventTypeOption;
  badge: string;
  subtitle: string;
  highlights: string[];
}

const GALLERY_ITEMS = [
  {
    src: '/images/paradise/ballroom.jpg',
    title: 'Grand Aula Ballroom — Wedding Banquet',
    caption: 'Main Hall · Round-Table Reception Setup',
  },
  {
    src: '/images/paradise/hero.jpg',
    title: 'Direct Courtyard Parking & Drop-Off',
    caption: '60+ Vehicles · Step-Free Access',
  },
  {
    src: '/images/paradise/room-suite.jpg',
    title: 'VIP Bridal & Executive Holding Suite',
    caption: 'Private Lounge & Dressing Room',
  },
  {
    src: '/images/paradise/room-deluxe.jpg',
    title: 'Corporate Seminar & Guest Accommodations',
    caption: 'Adjacent Suites for Event Hosts',
  },
  {
    src: '/images/paradise/room-standard.jpg',
    title: 'Guest Group Stay Wing',
    caption: 'Special Block Rates for Attendees',
  },
] as const;

const TECH_SPECS = [
  { icon: Maximize2, label: 'Total Area', value: '520 m²' },
  { icon: MoveVertical, label: 'Ceiling Height', value: '5.5 Meters' },
  { icon: Car, label: 'Courtyard Parking', value: '60+ Vehicles' },
  { icon: Mic2, label: 'Stage & Sound', value: 'Pro Audio + Lighting' },
  { icon: Wifi, label: 'Connectivity', value: '100 Mbps Fiber Wi-Fi' },
] as const;

const SEATING_LAYOUTS = [
  {
    name: 'Wedding Banquet (Round Table)',
    capacity: 'Up to 350 guests',
    detail: '10-seat banquet rounds with central aisle, pelaminan stage, and catering stations.',
  },
  {
    name: 'Theater Style (Seminar / Graduation)',
    capacity: 'Up to 500 guests',
    detail: 'High-capacity forward-facing rows ideal for keynote talks, ceremonies, and town halls.',
  },
  {
    name: 'Classroom Style (Training / Workshop)',
    capacity: 'Up to 180 guests',
    detail: 'Writing tables with power access, dual projection sightlines, and notepad setup.',
  },
  {
    name: 'U-Shape (Executive / Government Meeting)',
    capacity: 'Up to 80 guests',
    detail: 'Open-center leadership table supporting face-to-face discussion and podium audio.',
  },
] as const;

const PACKAGES: BallroomPackage[] = [
  {
    id: 'wedding',
    name: 'Intimate & Grand Wedding Package',
    eventType: 'Wedding',
    badge: 'Most Popular',
    subtitle: 'Complete Sidareja reception hall with host suite',
    highlights: [
      'Complimentary 1-night stay at VIP Suite',
      'Private bridal & family holding room',
      'Standard stage platform & sound system',
      'Dedicated courtyard parking marshals',
    ],
  },
  {
    id: 'seminar',
    name: 'Corporate & Government Seminar Package',
    eventType: 'Seminar / Corporate',
    badge: 'Full-Day / Half-Day',
    subtitle: 'Turnkey conference setup for regional teams & institutions',
    highlights: [
      'Flexible Full-Day or Half-Day hall rental',
      'HD projector / LED screen & wireless mics',
      '2x coffee breaks & Indonesian buffet lunch',
      '100 Mbps dedicated Wi-Fi & writing kits',
    ],
  },
  {
    id: 'reunion',
    name: 'Reunion & Family Gathering Package',
    eventType: 'Reunion / Gathering',
    badge: 'Group Value',
    subtitle: 'Warm celebration space for alumni, arisan & family milestones',
    highlights: [
      'Flexible family-style or buffet catering',
      'Acoustic sound setup & MC microphone',
      'Special group discount on Deluxe & Family rooms',
      'Extended late-evening courtyard access',
    ],
  },
];

export function BallroomClient() {
  const { locale, t } = useLanguage();
  const [hotelName, setHotelName] = useState('Hotel Paradise Sidareja');
  const [hotelPhone, setHotelPhone] = useState('+62 813-9534-3349');
  const [themePreset, setThemePreset] = useState<ThemePreset>('tropical-resort');

  const [eventType, setEventType] = useState<EventTypeOption>('Wedding');
  const [preferredDate, setPreferredDate] = useState('');
  const [guestCount, setGuestCount] = useState('150');
  const [contactName, setContactName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/settings');
        if (!res.ok) return;
        const json = await res.json();
        if (cancelled || !json?.settings) return;
        if (json.settings.hotelName) setHotelName(json.settings.hotelName);
        if (json.settings.phone) setHotelPhone(json.settings.phone);
        if (json.settings.themePreset) setThemePreset(json.settings.themePreset);
      } catch {
        // Use default hotel metadata if settings endpoint unavailable
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const tokens = getThemeTokens(themePreset);
  const waDigits = hotelPhone.replace(/[^\d]/g, '') || '6281395343349';

  function handleSelectPackage(pkg: BallroomPackage) {
    setEventType(pkg.eventType);
    setNotes(`Interested in: ${pkg.name}`);
    setSubmittedUrl(null);
    const el = document.getElementById('ballroom-inquiry');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = buildBallroomWhatsAppMessage({
      locale,
      hotelName,
      eventType,
      preferredDate,
      guestCount,
      contactName,
      whatsappNumber,
      notes,
    });

    const url = `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
    setSubmittedUrl(url);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  return (
    <div className={`min-h-screen ${tokens.pageBg}`}>
      <PublicHeader hotelName={hotelName} themePreset={themePreset} />

      <main className="mx-auto max-w-7xl space-y-14 px-4 py-8 sm:px-6 sm:py-10">
        {/* Breadcrumb & Hero Header */}
        <section className="space-y-6">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-[#5C6660]"
          >
            <Link href="/" className="hover:text-[#133C2D] hover:underline">
              {t.ballroom.home}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-[#133C2D]">{t.ballroom.breadcrumb}</span>
          </nav>

          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold tracking-[0.2em] text-[#5C6660] uppercase">
                {t.ballroom.eyebrow}
              </p>
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#133C2D] sm:text-4xl lg:text-5xl">
                {t.ballroom.heroTitle}
              </h1>
              <p className="text-sm leading-6 text-[#5C6660]">
                {t.ballroom.heroSub}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="inline-flex w-fit items-center gap-2 rounded-full border border-[#D6CFC0] bg-white px-4 py-2 text-xs font-semibold text-[#133C2D] shadow-xs transition hover:border-[#133C2D]/40 hover:bg-[#E8F1EC]"
            >
              <Compass className="h-4 w-4 text-[#C59B40]" />
              {t.ballroom.virtualTourBtn}
            </button>
          </div>

          {/* Asymmetric Bento Ballroom Gallery */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4 md:grid-rows-2">
            <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#E6E1D6] bg-stone-100 md:col-span-2 md:row-span-2 md:aspect-auto md:min-h-[380px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={GALLERY_ITEMS[0].src}
                alt={GALLERY_ITEMS[0].title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 text-white">
                <p className="font-serif text-lg font-semibold">
                  {GALLERY_ITEMS[0].title}
                </p>
                <p className="text-xs text-white/85">{GALLERY_ITEMS[0].caption}</p>
              </div>
            </div>

            {GALLERY_ITEMS.slice(1).map((item) => (
              <div
                key={item.title}
                className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#E6E1D6] bg-stone-100 md:aspect-auto md:min-h-[184px]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.src}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-3.5 text-white">
                  <p className="text-xs font-semibold">{item.title}</p>
                  <p className="text-[11px] text-white/80">{item.caption}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Main Content + Sticky Inquiry Sidebar */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-12 lg:col-span-7 xl:col-span-8">
            {/* Technical Specifications Bar */}
            <section className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-[#133C2D]">
                {t.ballroom.specsTitle}
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {TECH_SPECS.map((spec) => {
                  const Icon = spec.icon;
                  return (
                    <div
                      key={spec.label}
                      className="rounded-xl border border-[#E6E1D6] bg-white p-4 shadow-2xs"
                    >
                      <Icon className="h-4 w-4 text-[#133C2D]" />
                      <p className="mt-2.5 text-[11px] font-medium text-[#5C6660]">
                        {spec.label}
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-[#133C2D]">
                        {spec.value}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Seating Configurations Grid */}
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#133C2D]">
                  {t.ballroom.seatingTitle}
                </h2>
                <p className="mt-1 text-xs text-[#5C6660]">
                  {t.ballroom.seatingSub}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {SEATING_LAYOUTS.map((layout) => (
                  <div
                    key={layout.name}
                    className="flex flex-col justify-between rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-2xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif text-lg font-semibold text-[#133C2D]">
                          {layout.name}
                        </h3>
                        <Badge
                          variant="outline"
                          className="shrink-0 border-[#D6CFC0] bg-[#E8F1EC] font-mono text-[11px] font-semibold text-[#133C2D]"
                        >
                          <Users className="mr-1 h-3 w-3" />
                          {layout.capacity}
                        </Badge>
                      </div>
                      <p className="text-xs leading-5 text-[#5C6660]">
                        {layout.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Curated Event & Stay Packages */}
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#133C2D]">
                  {t.ballroom.packagesTitle}
                </h2>
                <p className="mt-1 text-xs text-[#5C6660]">
                  {t.ballroom.packagesSub}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {PACKAGES.map((pkg) => (
                  <article
                    key={pkg.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-2xs"
                  >
                    <div className="space-y-3">
                      <Badge
                        variant="outline"
                        className="border-[#D6CFC0] bg-[#F7F5F0] text-[10px] font-semibold text-[#133C2D]"
                      >
                        {pkg.badge}
                      </Badge>
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-[#133C2D]">
                          {pkg.name}
                        </h3>
                        <p className="mt-1 text-xs text-[#5C6660]">
                          {pkg.subtitle}
                        </p>
                      </div>
                      <ul className="space-y-2 border-t border-[#E6E1D6] pt-3">
                        {pkg.highlights.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs text-[#3E4741]"
                          >
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Button
                      type="button"
                      onClick={() => handleSelectPackage(pkg)}
                      className={cn(
                        'mt-5 w-full gap-1.5 text-xs font-semibold',
                        tokens.primaryBtn,
                      )}
                    >
                      {t.ballroom.inquirePackage}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </article>
                ))}
              </div>
            </section>
          </div>

          {/* Right Column: Sticky Event Inquiry & Date Availability Form */}
          <aside id="ballroom-inquiry" className="lg:col-span-5 xl:col-span-4">
            <div className="rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-sm lg:sticky lg:top-24">
              <div className="border-b border-[#E6E1D6] pb-4">
                <p className="text-[11px] font-semibold tracking-wider text-[#5C6660] uppercase">
                  {t.ballroom.conciergeEyebrow}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-[#133C2D]">
                  {t.ballroom.inquiryTitle}
                </h2>
                <p className="mt-1 text-xs text-[#5C6660]">
                  {t.ballroom.inquirySub}
                </p>
              </div>

              {submittedUrl && (
                <div className="mt-4 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    <span>Inquiry prepared for WhatsApp</span>
                  </div>
                  <p className="text-emerald-800">
                    If WhatsApp did not open automatically, click below to send your event inquiry.
                  </p>
                  <a
                    href={submittedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#133C2D] underline"
                  >
                    Open WhatsApp Message
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <form onSubmit={handleInquirySubmit} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <Label>Event Type</Label>
                  <Select
                    value={eventType}
                    onValueChange={(val) => {
                      if (val) setEventType(val as EventTypeOption);
                    }}
                  >
                    <SelectTrigger className="w-full text-xs">
                      <SelectValue>{eventType}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Wedding">Wedding</SelectItem>
                      <SelectItem value="Seminar / Corporate">
                        Seminar / Corporate
                      </SelectItem>
                      <SelectItem value="Reunion / Gathering">
                        Reunion / Gathering
                      </SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="eq-date">Preferred Date</Label>
                    <Input
                      id="eq-date"
                      type="date"
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="eq-guests">Est. Guests</Label>
                    <Input
                      id="eq-guests"
                      type="number"
                      required
                      min={10}
                      max={600}
                      value={guestCount}
                      onChange={(e) => setGuestCount(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="eq-contact">Contact Name / Organization</Label>
                  <Input
                    id="eq-contact"
                    required
                    minLength={2}
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Budi Santoso / PT Maju"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="eq-wa">WhatsApp Number</Label>
                  <Input
                    id="eq-wa"
                    required
                    minLength={8}
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+62 812-3456-7890"
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="eq-notes">Notes &amp; Requirements</Label>
                  <textarea
                    id="eq-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Stage setup, catering preferences, or guest room blocks..."
                    className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  />
                </div>

                <Button
                  type="submit"
                  className={cn('w-full gap-2 py-2.5 text-xs font-semibold', tokens.primaryBtn)}
                >
                  <Send className="h-3.5 w-3.5" />
                  {t.ballroom.sendInquiry}
                </Button>
              </form>
            </div>
          </aside>
        </div>
      </main>

      {/* 360° Virtual Tour Placeholder Modal */}
      <Dialog open={tourOpen} onOpenChange={setTourOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-serif text-xl text-[#133C2D]">
              <Compass className="h-5 w-5 text-[#C59B40]" />
              360° Virtual Ballroom Tour
            </DialogTitle>
            <DialogDescription>
              Interactive panoramic walkthrough of our 520 m² Aula &amp; Ballroom is being prepared. In the meantime, you can schedule a live video or in-person site visit with our events coordinator.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-hidden rounded-xl border border-[#E6E1D6]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/paradise/ballroom.jpg"
              alt="Aula Ballroom preview"
              className="aspect-video w-full object-cover"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTourOpen(false)}>
              Close
            </Button>
            <a
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                `Halo ${hotelName}, saya ingin menjadwalkan survei lokasi / video walkthrough Aula & Ballroom.`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#133C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3024]"
            >
              Schedule Site Visit
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
