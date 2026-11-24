import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB, logAudit } from '@/lib/data';
import { isAuthorized } from '@/lib/auth';
import { DB } from '@/types';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET /api/admin/backup - Download complete database
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_CACHE_HEADERS });
  }

  try {
    const db = await readDB();
    const filename = `sargamela-backup-${new Date().toISOString().slice(0, 10)}.json`;
    return new NextResponse(JSON.stringify(db, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`,
        ...NO_CACHE_HEADERS,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to generate backup' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}

// POST /api/admin/backup - Restore database from uploaded JSON
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const uploaded = (await request.json()) as DB;

    if (!uploaded || !Array.isArray(uploaded.zones) || !Array.isArray(uploaded.categories)) {
      return NextResponse.json({ error: 'Invalid backup format. Missing required zones or categories.' }, { status: 400 });
    }

    logAudit(uploaded, 'RESTORE_DATABASE', `Database restored from backup: ${uploaded.zones.length} madrasas, ${uploaded.results.length} results`);
    await writeDB(uploaded);

    return NextResponse.json({ ok: true, message: 'Database restored successfully', db: uploaded }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to restore database' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
