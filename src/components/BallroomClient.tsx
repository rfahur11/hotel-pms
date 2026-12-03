'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Car,
  Check,
  CheckCircle2,
  ChevronRight,
  Compass,
  Loader2,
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
import type { BallroomGallerySlot, BallroomSeatingLayout } from '@/db/schema';
import { buildBallroomWhatsAppMessage, useLanguage } from '@/lib/i18n';
import { getThemeTokens, type ThemePreset } from '@/lib/themes';
import { cn } from '@/lib/utils';
import { broadcastParadiseSync } from '@/lib/broadcast';

type EventTypeOption =
  | 'Wedding'
  | 'Seminar / Corporate'
  | 'Reunion / Gathering'
  | 'Other';

export interface PublicBallroomProfile {
  id: number;
  galleryImages: BallroomGallerySlot[];
  totalArea: string;
  ceilingHeight: string;
  parkingCapacity: string;
  stageSoundSpec: string;
  wifiSpec: string;
  virtualTourUrl: string;
  seatingLayouts: BallroomSeatingLayout[];
}

export interface PublicBallroomPackage {
  id: number;
  slug: string;
  eventType: string;
  badgeId: string;
  badgeEn: string;
  titleId: string;
  titleEn: string;
  subtitleId: string;
  subtitleEn: string;
  inclusionsId: string[];
  inclusionsEn: string[];
  sortOrder: number;
  isActive: boolean;
}

interface BallroomClientProps {
  profile: PublicBallroomProfile | null;
  packages: PublicBallroomPackage[];
  hotelName: string;
  hotelPhone: string;
  themePreset: ThemePreset;
}

export function BallroomClient({
  profile,
  packages,
  hotelName,
  hotelPhone,
  themePreset,
}: BallroomClientProps) {
  const { locale, t } = useLanguage();
  const [eventType, setEventType] = useState<EventTypeOption>('Wedding');
  const [preferredDate, setPreferredDate] = useState('');
  const [guestCount, setGuestCount] = useState('150');
  const [contactName, setContactName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);

  const tokens = getThemeTokens(themePreset);
  const waDigits = hotelPhone.replace(/[^\d]/g, '');

  const gallery = profile?.galleryImages ?? [];
  const seatingLayouts = profile?.seatingLayouts ?? [];

  const techSpecs = profile
    ? [
        { icon: Maximize2, label: t.ballroom.specArea, value: profile.totalArea },
        { icon: MoveVertical, label: t.ballroom.specCeiling, value: profile.ceilingHeight },
        {
          icon: Car,
          label: t.ballroom.specParking,
          value: `${profile.parkingCapacity} ${t.ballroom.vehiclesSuffix}`,
        },
        { icon: Mic2, label: t.ballroom.specSound, value: profile.stageSoundSpec },
        { icon: Wifi, label: t.ballroom.specWifi, value: profile.wifiSpec },
      ]
    : [];

  function handleSelectPackage(pkg: PublicBallroomPackage) {
    const validTypes: EventTypeOption[] = [
      'Wedding',
      'Seminar / Corporate',
      'Reunion / Gathering',
      'Other',
    ];
    const nextType = validTypes.includes(pkg.eventType as EventTypeOption)
      ? (pkg.eventType as EventTypeOption)
      : 'Other';
    setEventType(nextType);
    const title = locale === 'id' ? pkg.titleId : pkg.titleEn;
    setNotes(`${t.ballroom.interestedPrefix} ${title}`);
    setSubmittedUrl(null);
    setSubmitError(null);
    const el = document.getElementById('ballroom-inquiry');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  async function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/ballroom/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType,
          preferredDate,
          guestCount: Number(guestCount),
          contactName,
          whatsappNumber,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.message ?? `HTTP ${res.status}`);
      }
      broadcastParadiseSync('ballroom');

      const localizedEventType = t.ballroom.eventTypes[eventType] ?? eventType;
      const text = buildBallroomWhatsAppMessage({
        locale,
        hotelName,
        eventType: localizedEventType,
        preferredDate,
        guestCount,
        contactName,
        whatsappNumber,
        notes,
      });

      if (waDigits) {
        const url = `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
        setSubmittedUrl(url);
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        setSubmittedUrl('#submitted');
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to submit inquiry.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  const primaryImage = gallery[0];
  const secondaryImages = gallery.slice(1, 5);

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
          {primaryImage && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4 md:grid-rows-2">
              <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#E6E1D6] bg-stone-100 md:col-span-2 md:row-span-2 md:aspect-auto md:min-h-[380px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={primaryImage.url}
                  alt={locale === 'id' ? primaryImage.titleId : primaryImage.titleEn}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 text-white">
                  <p className="font-serif text-lg font-semibold">
                    {locale === 'id' ? primaryImage.titleId : primaryImage.titleEn}
                  </p>
                  <p className="text-xs text-white/85">
                    {locale === 'id' ? primaryImage.captionId : primaryImage.captionEn}
                  </p>
                </div>
              </div>

              {secondaryImages.map((item, idx) => (
                <div
                  key={`${item.url}-${idx}`}
                  className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#E6E1D6] bg-stone-100 md:aspect-auto md:min-h-[184px]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={locale === 'id' ? item.titleId : item.titleEn}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-3.5 text-white">
                    <p className="text-xs font-semibold">
                      {locale === 'id' ? item.titleId : item.titleEn}
                    </p>
                    <p className="text-[11px] text-white/80">
                      {locale === 'id' ? item.captionId : item.captionEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Main Content + Sticky Inquiry Sidebar */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-12 lg:col-span-7 xl:col-span-8">
            {/* Technical Specifications Bar */}
            {techSpecs.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-[#133C2D]">
                  {t.ballroom.specsTitle}
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {techSpecs.map((spec) => {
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
            )}

            {/* Seating Configurations Grid */}
            {seatingLayouts.length > 0 && (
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
                  {seatingLayouts.map((layout) => (
                    <div
                      key={layout.key}
                      className="flex flex-col justify-between rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-2xs"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-lg font-semibold text-[#133C2D]">
                            {locale === 'id' ? layout.nameId : layout.nameEn}
                          </h3>
                          <Badge
                            variant="outline"
                            className="shrink-0 border-[#D6CFC0] bg-[#E8F1EC] font-mono text-[11px] font-semibold text-[#133C2D]"
                          >
                            <Users className="mr-1 h-3 w-3" />
                            {locale === 'id' ? layout.capacityId : layout.capacityEn}
                          </Badge>
                        </div>
                        <p className="text-xs leading-5 text-[#5C6660]">
                          {locale === 'id' ? layout.detailId : layout.detailEn}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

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

              {packages.length === 0 ? (
                <div className="rounded-2xl border border-[#E6E1D6] bg-white p-8 text-center text-xs text-[#5C6660]">
                  {t.ballroom.noPackages}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {packages.map((pkg) => {
                    const badgeText = locale === 'id' ? pkg.badgeId : pkg.badgeEn;
                    const titleText = locale === 'id' ? pkg.titleId : pkg.titleEn;
                    const subtitleText =
                      locale === 'id' ? pkg.subtitleId : pkg.subtitleEn;
                    const highlights =
                      locale === 'id' ? pkg.inclusionsId : pkg.inclusionsEn;

                    return (
                      <article
                        key={pkg.id}
                        className="flex flex-col justify-between rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-2xs"
                      >
                        <div className="space-y-3">
                          {badgeText && (
                            <Badge
                              variant="outline"
                              className="border-[#D6CFC0] bg-[#F7F5F0] text-[10px] font-semibold text-[#133C2D]"
                            >
                              {badgeText}
                            </Badge>
                          )}
                          <div>
                            <h3 className="font-serif text-lg font-semibold text-[#133C2D]">
                              {titleText}
                            </h3>
                            <p className="mt-1 text-xs text-[#5C6660]">
                              {subtitleText}
                            </p>
                          </div>
                          <ul className="space-y-2 border-t border-[#E6E1D6] pt-3">
                            {highlights.map((item, idx) => (
                              <li
                                key={`${pkg.id}-${idx}`}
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
                    );
                  })}
                </div>
              )}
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

              {submitError && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {submittedUrl && (
                <div className="mt-4 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    <span>{t.ballroom.inquiryPrepared}</span>
                  </div>
                  <p className="text-emerald-800">{t.ballroom.inquiryFallback}</p>
                  {submittedUrl !== '#submitted' && (
                    <a
                      href={submittedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#133C2D] underline"
                    >
                      {t.ballroom.openWhatsApp}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}

              <form onSubmit={(e) => void handleInquirySubmit(e)} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <Label>{t.ballroom.eventType}</Label>
                  <Select
                    value={eventType}
                    onValueChange={(val) => {
                      if (val) setEventType(val as EventTypeOption);
                    }}
                  >
                    <SelectTrigger className="w-full text-xs">
                      <SelectValue>
                        {t.ballroom.eventTypes[eventType] ?? eventType}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Wedding">
                        {t.ballroom.eventTypes.Wedding}
                      </SelectItem>
                      <SelectItem value="Seminar / Corporate">
                        {t.ballroom.eventTypes['Seminar / Corporate']}
                      </SelectItem>
                      <SelectItem value="Reunion / Gathering">
                        {t.ballroom.eventTypes['Reunion / Gathering']}
                      </SelectItem>
                      <SelectItem value="Other">
                        {t.ballroom.eventTypes.Other}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="eq-date">{t.ballroom.preferredDate}</Label>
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
                    <Label htmlFor="eq-guests">{t.ballroom.estGuests}</Label>
                    <Input
                      id="eq-guests"
                      type="number"
                      required
                      min={10}
                      max={2000}
                      value={guestCount}
                      onChange={(e) => setGuestCount(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="eq-contact">{t.ballroom.contactName}</Label>
                  <Input
                    id="eq-contact"
                    required
                    minLength={2}
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder={t.ballroom.contactPlaceholder}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="eq-wa">{t.ballroom.whatsappNumber}</Label>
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
                  <Label htmlFor="eq-notes">{t.ballroom.notes}</Label>
                  <textarea
                    id="eq-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.ballroom.notesPlaceholder}
                    className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className={cn(
                    'w-full gap-2 py-2.5 text-xs font-semibold',
                    tokens.primaryBtn,
                  )}
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  {submitting
                    ? locale === 'id'
                      ? 'Mengirim...'
                      : 'Sending...'
                    : t.ballroom.sendInquiry}
                </Button>
              </form>
            </div>
          </aside>
        </div>
      </main>

      {/* 360° Virtual Tour Modal */}
      <Dialog open={tourOpen} onOpenChange={setTourOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-serif text-xl text-[#133C2D]">
              <Compass className="h-5 w-5 text-[#C59B40]" />
              {t.ballroom.virtualTourTitle}
            </DialogTitle>
            <DialogDescription>{t.ballroom.virtualTourDesc}</DialogDescription>
          </DialogHeader>
          {primaryImage && (
            <div className="overflow-hidden rounded-xl border border-[#E6E1D6]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={primaryImage.url}
                alt={locale === 'id' ? primaryImage.titleId : primaryImage.titleEn}
                className="aspect-video w-full object-cover"
              />
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTourOpen(false)}>
              {t.ballroom.closeBtn}
            </Button>
            {profile?.virtualTourUrl ? (
              <a
                href={profile.virtualTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#133C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3024]"
              >
                {t.ballroom.openVirtualTour}
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              waDigits && (
                <a
                  href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                    locale === 'id'
                      ? `Halo ${hotelName}, saya ingin menjadwalkan survei lokasi / video walkthrough Aula & Ballroom.`
                      : `Hello ${hotelName}, I would like to schedule a site visit / video walkthrough of the Aula & Ballroom.`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#133C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3024]"
                >
                  {t.ballroom.scheduleVisit}
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              )
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
