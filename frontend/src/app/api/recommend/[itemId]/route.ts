import type { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  ctx: RouteContext<'/api/recommend/[itemId]'>
) {
  const { itemId } = await ctx.params;
  const count = req.nextUrl.searchParams.get('count') ?? '3';

  const boundUrl =
    process.env.BACKEND_URL ||
    (process.env.NODE_ENV !== 'production'
      ? process.env.API_URL || 'http://127.0.0.1:8000'
      : '');

  if (!boundUrl) {
    return Response.json(
      { error: 'BACKEND_URL service binding is not configured.' },
      { status: 503 }
    );
  }

  const base = boundUrl.endsWith('/') ? boundUrl : `${boundUrl}/`;
  const target = new URL(
    `recommend/${encodeURIComponent(itemId)}?count=${encodeURIComponent(count)}`,
    base
  );

  try {
    const res = await fetch(target, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      return Response.json(
        { error: 'Upstream recommendation request failed.' },
        { status: res.status }
      );
    }
    const data = await res.json();
    return Response.json(data);
  } catch {
    return Response.json(
      { error: 'Recommendation service unavailable.' },
      { status: 502 }
    );
  }
}
