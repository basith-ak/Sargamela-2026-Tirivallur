import { NextRequest, NextResponse } from 'next/server';
import { getStorageInfo } from '@/lib/data';
import { isAuthorized } from '@/lib/auth';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET /api/admin/storage-check — diagnose storage configuration
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_CACHE_HEADERS });
  }

  const info = getStorageInfo();

  // Check which env vars are present (show only existence, never the value)
  const envCheck = {
    BLOB_READ_WRITE_TOKEN: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    VERCEL_BLOB_READ_WRITE_TOKEN: Boolean(process.env.VERCEL_BLOB_READ_WRITE_TOKEN),
    NEXT_PUBLIC_BLOB_READ_WRITE_TOKEN: Boolean(process.env.NEXT_PUBLIC_BLOB_READ_WRITE_TOKEN),
    VERCEL: Boolean(process.env.VERCEL),
    KV_REST_API_URL: Boolean(process.env.KV_REST_API_URL),
    KV_REST_API_TOKEN: Boolean(process.env.KV_REST_API_TOKEN),
  };

  return NextResponse.json({
    storageInfo: info,
    envCheck,
    message: info.persistent
      ? '✅ Persistent storage is connected!'
      : '⚠️ No persistent storage detected. Please ensure BLOB_READ_WRITE_TOKEN is set in Vercel Project → Settings → Environment Variables.',
  }, { headers: NO_CACHE_HEADERS });
}
