'use client';

import { useState } from 'react';
import { Calendar, ExternalLink, Sparkles, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import type { ThemePreset } from '@/lib/themes';
import { buildBallroomWhatsAppMessage, useLanguage } from '@/lib/i18n';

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
}: BallroomInquiryModalProps) {
  const { locale, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [eventType, setEventType] = useState<string>(EVENT_TYPES[0]);
  const [eventDate, setEventDate] = useState('');
  const [guestCount, setGuestCount] = useState(120);
  const [organizerName, setOrganizerName] = useState('');

  const digits = phone.replace(/[^0-9]/g, '');
  const waNumber = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits || '6281395343349';

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = buildBallroomWhatsAppMessage({
      locale,
      hotelName,
      eventType,
      preferredDate: eventDate,
      guestCount,
      contactName: organizerName,
    });

    const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button type="button" size="lg" className="gap-2">
            <Sparkles className="h-4 w-4" />
            {t.homeSections.inquireNow}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ballroom & Group Event Inquiry</DialogTitle>
          <DialogDescription>
            Send event details directly to {hotelName} reception via WhatsApp.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="organizer-name">Your Name</Label>
            <Input
              id="organizer-name"
              type="text"
              required
              minLength={2}
              value={organizerName}
              onChange={(e) => setOrganizerName(e.target.value)}
              placeholder="Rina Wijaya"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Event Type</Label>
            <Select
              value={eventType}
              onValueChange={(val) => {
                if (val) setEventType(val);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EVENT_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="event-date" className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Event Date
              </Label>
              <Input
                id="event-date"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="guest-count" className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                Guests
              </Label>
              <Input
                id="guest-count"
                type="number"
                required
                min={10}
                max={1000}
                value={guestCount}
                onChange={(e) => setGuestCount(Number(e.target.value))}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" className="gap-1.5">
              Send via WhatsApp
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
