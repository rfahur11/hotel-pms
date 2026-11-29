import { Suspense } from 'react';
import { RoomsCatalogClient } from '@/components/RoomsCatalogClient';

type SearchParamsPromise = Promise<{
  checkIn?: string;
  checkOut?: string;
  adults?: string;
  children?: string;
  rooms?: string;
}>;

// TECH-LOCK: Next.js 16 async searchParams awaited inside <Suspense> boundary
async function RoomsCatalogLoader({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  const sp = await searchParams;
  const adults = Math.min(20, Math.max(1, Number(sp.adults) || 2));
  const childrenCount = Math.min(10, Math.max(0, Number(sp.children) || 0));
  const rooms = Math.min(10, Math.max(1, Number(sp.rooms) || 1));

  return (
    <RoomsCatalogClient
      initialCheckIn={sp.checkIn}
      initialCheckOut={sp.checkOut}
      initialAdults={adults}
      initialChildren={childrenCount}
      initialRooms={rooms}
    />
  );
}

export default function RoomsPage({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8F5] p-10">
          <div className="mx-auto h-64 max-w-7xl animate-pulse rounded-2xl border border-border bg-white" />
        </div>
      }
    >
      <RoomsCatalogLoader searchParams={searchParams} />
    </Suspense>
  );
}
