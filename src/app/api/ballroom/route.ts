import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/http';
import { getBallroomProfile, listBallroomPackages } from '@/services/ballroom';

export async function GET() {
  try {
    const [profile, packages] = await Promise.all([
      getBallroomProfile(),
      listBallroomPackages(true),
    ]);
    return NextResponse.json({ profile, packages });
  } catch (err) {
    return handleApiError(err);
  }
}
