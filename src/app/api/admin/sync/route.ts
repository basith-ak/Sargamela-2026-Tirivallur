import { NextRequest, NextResponse } from 'next/server';
import { syncToCloud, readDB, getStorageInfo } from '@/lib/data';
import { isAuthorized } from '@/lib/auth';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_CACHE_HEADERS });
  }

  try {
    const result = await syncToCloud();
    return NextResponse.json(result, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    console.error('API /api/admin/sync error:', error);
    return NextResponse.json(
      { ok: false, message: error?.message || 'Sync failed', mode: 'unknown' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_CACHE_HEADERS });
  }

  const info = getStorageInfo();
  return NextResponse.json(info, { headers: NO_CACHE_HEADERS });
}
