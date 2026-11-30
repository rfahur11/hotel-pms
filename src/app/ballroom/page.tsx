import type { Metadata } from 'next';
import { BallroomClient } from '@/components/BallroomClient';
import { getBallroomProfile, listBallroomPackages } from '@/services/ballroom';
import { getHotelSettings } from '@/services/settings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Aula & Ballroom | Hotel Paradise Sidareja',
  description:
    'Host weddings up to 350 banquet guests, seminars up to 500 theater seats, and corporate gatherings at Hotel Paradise Sidareja Aula & Ballroom.',
};

export default async function BallroomPage() {
  const [profile, packages, settings] = await Promise.all([
    getBallroomProfile(),
    listBallroomPackages(true),
    getHotelSettings(),
  ]);

  return (
    <BallroomClient
      profile={profile}
      packages={packages}
      hotelName={settings?.hotelName ?? 'Hotel Paradise Sidareja'}
      hotelPhone={settings?.phone ?? ''}
      themePreset={settings?.themePreset ?? 'tropical-resort'}
    />
  );
}
