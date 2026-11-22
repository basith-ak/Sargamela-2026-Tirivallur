import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB } from '@/lib/data';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'sargamela2026';

function checkAuth(request: NextRequest): boolean {
  return request.headers.get('x-admin-password') === ADMIN_PASSWORD;
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const db = readDB();

  if (body.status) db.eventInfo.status = body.status;
  if (body.bannerImage !== undefined) db.eventInfo.bannerImage = body.bannerImage || null;
  if (body.pointSystem) db.pointSystem = body.pointSystem;
  if (body.latestUpdates) db.latestUpdates = body.latestUpdates;

  writeDB(db);

  return NextResponse.json({ ok: true, eventInfo: db.eventInfo });
}

