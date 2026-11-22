import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB, logAudit } from '@/lib/data';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'sargamela2026';

function checkAuth(request: NextRequest): boolean {
  return request.headers.get('x-admin-password') === ADMIN_PASSWORD;
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const db = readDB();
    return NextResponse.json({
      eventInfo: db.eventInfo,
      auditLogs: db.auditLogs || [],
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = readDB();

    if (body.status && ['Upcoming', 'Live', 'Completed'].includes(body.status)) {
      db.eventInfo.status = body.status;
    }
    if (body.name !== undefined) db.eventInfo.name = body.name;
    if (body.edition !== undefined) db.eventInfo.edition = body.edition;
    if (body.organizer !== undefined) db.eventInfo.organizer = body.organizer;
    if (body.contactEmail !== undefined) db.eventInfo.contactEmail = body.contactEmail;
    if (body.contactPhone !== undefined) db.eventInfo.contactPhone = body.contactPhone;
    if (body.instagramUrl !== undefined) db.eventInfo.instagramUrl = body.instagramUrl;
    if (body.youtubeUrl !== undefined) db.eventInfo.youtubeUrl = body.youtubeUrl;
    if (body.bannerImage !== undefined) db.eventInfo.bannerImage = body.bannerImage || null;
    if (body.latestUpdates) db.latestUpdates = body.latestUpdates;

    writeDB(db);
    logAudit(db, 'UPDATE_SETTINGS', `Updated event configuration. Status: ${db.eventInfo.status}`);

    return NextResponse.json({ ok: true, eventInfo: db.eventInfo });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 });
  }
}
