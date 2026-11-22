import { NextRequest, NextResponse } from 'next/server';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'sargamela2026';

export async function POST(request: NextRequest) {
  try {
    const headerPwd = request.headers.get('x-admin-password');
    if (headerPwd === ADMIN_PASSWORD) {
      return NextResponse.json({ ok: true });
    }

    const body = await request.json();
    if (body.password === ADMIN_PASSWORD) {
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
