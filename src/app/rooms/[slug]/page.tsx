import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { and, asc, eq, ne } from 'drizzle-orm';
import { RoomDetailClient } from '@/components/RoomDetailClient';
import { db } from '@/db';
import { roomTypes } from '@/db/schema';

type ParamsPromise = Promise<{ slug: string }>;
type SearchParamsPromise = Promise<{
  checkIn?: string;
  checkOut?: string;
  adults?: string;
  children?: string;
  rooms?: string;
}>;

// TECH-LOCK: Next.js 16 async params & searchParams
export async function generateMetadata({
  params,
}: {
  params: ParamsPromise;
}): Promise<Metadata> {
  const { slug } = await params;
  const [rt] = await db
    .select({ name: roomTypes.name, description: roomTypes.description })
    .from(roomTypes)
    .where(eq(roomTypes.slug, slug));

  if (!rt) {
    return { title: 'Room Not Found — Hotel Paradise Sidareja' };
  }
  return {
    title: `${rt.name} — Hotel Paradise Sidareja`,
    description: rt.description,
  };
}

async function RoomDetailLoader({
  params,
  searchParams,
}: {
  params: ParamsPromise;
  searchParams: SearchParamsPromise;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const [room] = await db
    .select()
    .from(roomTypes)
    .where(and(eq(roomTypes.slug, slug), eq(roomTypes.isActive, true)));

  if (!room) {
    notFound();
  }

  const otherRooms = await db
    .select()
    .from(roomTypes)
    .where(and(ne(roomTypes.id, room.id), eq(roomTypes.isActive, true)))
    .orderBy(asc(roomTypes.baseRateCents));

  const adults = Math.min(20, Math.max(1, Number(sp.adults) || 2));
  const childrenCount = Math.min(10, Math.max(0, Number(sp.children) || 0));
  const roomsCount = Math.min(10, Math.max(1, Number(sp.rooms) || 1));

  return (
    <RoomDetailClient
      room={room}
      otherRooms={otherRooms}
      initialCheckIn={sp.checkIn}
      initialCheckOut={sp.checkOut}
      initialAdults={adults}
      initialChildren={childrenCount}
      initialRooms={roomsCount}
    />
  );
}

export default function RoomDetailPage({
  params,
  searchParams,
}: {
  params: ParamsPromise;
  searchParams: SearchParamsPromise;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8F5] p-10">
          <div className="mx-auto h-96 max-w-7xl animate-pulse rounded-2xl border border-border bg-white" />
        </div>
      }
    >
      <RoomDetailLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
