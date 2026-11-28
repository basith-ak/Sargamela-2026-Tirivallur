import { NextRequest, NextResponse } from 'next/server';
import { recordVisitorHit } from '@/lib/visitors';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const BOT_PATTERN = /bot|crawler|spider|headless|lighthouse|pingdom|uptime/i;

export async function POST(request: NextRequest) {
  try {
    const ua = request.headers.get('user-agent') || '';
    if (BOT_PATTERN.test(ua)) {
      return NextResponse.json({ ok: true, ignored: true }, { headers: NO_CACHE_HEADERS });
    }

    const body = await request.json();
    const visitorId = typeof body?.visitorId === 'string' ? body.visitorId.slice(0, 64) : '';
    const rawPath = typeof body?.path === 'string' ? body.path : '/';

    if (!visitorId || rawPath.startsWith('/admin')) {
      return NextResponse.json({ ok: true, ignored: true }, { headers: NO_CACHE_HEADERS });
    }

    await recordVisitorHit({
      visitorId,
      isNewVisitor: Boolean(body?.isNewVisitor),
      isNewSession: Boolean(body?.isNewSession),
      path: rawPath,
      isHeartbeat: Boolean(body?.isHeartbeat),
    });

    return NextResponse.json({ ok: true }, { headers: NO_CACHE_HEADERS });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200, headers: NO_CACHE_HEADERS });
  }
}
