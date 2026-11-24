import { NextResponse } from 'next/server';
import { readDB, computeLeaderboard } from '@/lib/data';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const db = await readDB();
    const leaderboard = computeLeaderboard(db, false);
    return NextResponse.json(leaderboard, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    console.error('API /api/leaderboard error:', error);
    return NextResponse.json({ error: 'Failed to compute leaderboard' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}
