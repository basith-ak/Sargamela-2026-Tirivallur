import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB, logAudit } from '@/lib/data';
import { isAuthorized } from '@/lib/auth';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_CACHE_HEADERS });
  }

  try {
    const db = await readDB();
    return NextResponse.json({
      eventInfo: db.eventInfo,
      auditLogs: db.auditLogs || [],
    }, {
      headers: NO_CACHE_HEADERS,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = await readDB(true);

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

    logAudit(db, 'UPDATE_SETTINGS', `Updated event configuration. Status: ${db.eventInfo.status}`);
    await writeDB(db);

    return NextResponse.json({ ok: true, eventInfo: db.eventInfo }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to save settings' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
