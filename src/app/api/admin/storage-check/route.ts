import { NextRequest, NextResponse } from 'next/server';
import { getStorageInfo, readDB } from '@/lib/data';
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

  let blobDebug: any = null;
  const token =
    process.env.BLOB_READ_WRITE_TOKEN ||
    process.env.VERCEL_BLOB_READ_WRITE_TOKEN ||
    process.env.NEXT_PUBLIC_BLOB_READ_WRITE_TOKEN;

  if (token) {
    try {
      const { list, head } = await import('@vercel/blob');
      const { blobs } = await list({ prefix: 'db.json', token });
      let headMeta = null;
      try {
        headMeta = await head('db.json', { token });
      } catch (e: any) {
        headMeta = { error: e?.message || String(e) };
      }
      blobDebug = {
        blobCount: blobs.length,
        pathnames: blobs.map((b) => ({ pathname: b.pathname, size: b.size, uploadedAt: b.uploadedAt })),
        headDbJson: headMeta,
      };
    } catch (e: any) {
      blobDebug = { error: e?.message || String(e) };
    }
  }

  const currentDb = await readDB(true);

  return NextResponse.json({
    storageInfo: info,
    envCheck,
    blobDebug,
    activeSummary: {
      zonesCount: currentDb.zones.length,
      resultsCount: currentDb.results.length,
      newsCount: currentDb.news.length,
    },
    message: info.persistent
      ? '✅ Persistent storage is connected!'
      : '⚠️ No persistent storage detected. Please ensure BLOB_READ_WRITE_TOKEN is set in Vercel Project → Settings → Environment Variables.',
  }, { headers: NO_CACHE_HEADERS });
}
