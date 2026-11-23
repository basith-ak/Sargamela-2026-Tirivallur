import { NextRequest, NextResponse } from 'next/server';
import { getExpectedPassword } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const expected = getExpectedPassword();
    const headerPwd = (request.headers.get('x-admin-password') || '').trim();
    if (headerPwd && headerPwd === expected) {
      return NextResponse.json({ ok: true });
    }

    const body = await request.json().catch(() => ({}));
    const bodyPwd = (body.password || '').trim();
    if (bodyPwd === expected) {
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
