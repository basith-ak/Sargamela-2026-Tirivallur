import { NextResponse } from 'next/server';
import { readDB } from '@/lib/data';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const db = await readDB();

    // Sort: flash+pinned first, then by date desc
    const sorted = [...db.news].sort((a, b) => {
      if (a.isFlash && a.isPinned && !(b.isFlash && b.isPinned)) return -1;
      if (!(a.isFlash && a.isPinned) && b.isFlash && b.isPinned) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return NextResponse.json(sorted, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to get news' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}
