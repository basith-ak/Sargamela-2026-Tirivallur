import { NextResponse } from 'next/server';
import { readDB, computeLeaderboard, getStorageInfo } from '@/lib/data';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const forceFresh = searchParams.get('fresh') === '1';
    const db = await readDB(forceFresh);
    const activeZones = db.zones.filter((z) => z.active !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const sortedCategories = [...db.categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const leaderboard = computeLeaderboard(db, false);
    const top3 = leaderboard.slice(0, 3);
    const flashNews = db.news.find((n) => n.isFlash && n.isPinned) ?? db.news.find((n) => n.isFlash) ?? null;

    const dynamicEventInfo = {
      ...db.eventInfo,
      totalZones: activeZones.length,
      totalCategories: sortedCategories.length,
    };

    return NextResponse.json({
      eventInfo: dynamicEventInfo,
      zones: activeZones,
      categories: sortedCategories,
      scoringConfig: db.scoringConfig,
      leaderboard,
      top3,
      flashNews,
      latestUpdates: db.latestUpdates,
      storageInfo: getStorageInfo(),
      db, // Full DB object for admin module
    }, {
      headers: NO_CACHE_HEADERS,
    });
  } catch (error) {
    console.error('API /api/data error:', error);
    return NextResponse.json({ error: 'Failed to read data' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}
