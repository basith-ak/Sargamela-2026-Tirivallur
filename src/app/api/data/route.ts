import { NextResponse } from 'next/server';
import { readDB, computeLeaderboard } from '@/lib/data';

export async function GET() {
  try {
    const db = readDB();
    const leaderboard = computeLeaderboard(db);
    const top3 = leaderboard.slice(0, 3);
    const flashNews = db.news.find(n => n.isFlash && n.isPinned) ?? null;

    return NextResponse.json({
      eventInfo: db.eventInfo,
      zones: db.zones,
      categories: db.categories,
      leaderboard,
      top3,
      flashNews,
      latestUpdates: db.latestUpdates,
      db,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to read data' }, { status: 500 });
  }
}

