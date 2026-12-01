import { NextResponse, type NextRequest } from 'next/server';
import { getNeonAuth } from '@/lib/neon-auth';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ path: string[] }> };

async function dispatch(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  request: NextRequest,
  context: RouteContext
) {
  try {
    const handler = getNeonAuth().handler();
    return await handler[method](request, context);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Neon Auth error';
    return NextResponse.json({ message }, { status: 500 });
  }
}

export const GET = (req: NextRequest, ctx: RouteContext) => dispatch('GET', req, ctx);
export const POST = (req: NextRequest, ctx: RouteContext) => dispatch('POST', req, ctx);
export const PUT = (req: NextRequest, ctx: RouteContext) => dispatch('PUT', req, ctx);
export const PATCH = (req: NextRequest, ctx: RouteContext) => dispatch('PATCH', req, ctx);
export const DELETE = (req: NextRequest, ctx: RouteContext) => dispatch('DELETE', req, ctx);
