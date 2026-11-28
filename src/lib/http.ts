import { NextResponse } from 'next/server';
import { AppError } from '@/lib/errors';

export function handleApiError(err: unknown) {
  if (err && typeof err === 'object' && 'digest' in err) {
    throw err;
  }
  if (err instanceof AppError) {
    return NextResponse.json(
      { error: err.code, message: err.message },
      { status: err.statusCode }
    );
  }
  console.error('Unhandled API error:', err);
  return NextResponse.json(
    { error: 'INTERNAL_ERROR', message: 'Unexpected server error.' },
    { status: 500 }
  );
}
