import type { Metadata } from 'next';
import { BallroomClient } from '@/components/BallroomClient';

export const metadata: Metadata = {
  title: 'Aula & Ballroom | Hotel Paradise Sidareja',
  description:
    'Host weddings up to 350 banquet guests, seminars up to 500 theater seats, and corporate gatherings at Hotel Paradise Sidareja Aula & Ballroom.',
};

export default function BallroomPage() {
  return <BallroomClient />;
}
