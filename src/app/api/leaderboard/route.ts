import { NextResponse } from 'next/server';
import { readDB, computeLeaderboard } from '@/lib/data';

export async function GET() {
  try {
    const db = readDB();
    const leaderboard = computeLeaderboard(db);
    return NextResponse.json(leaderboard);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to compute leaderboard' }, { status: 500 });
  }
}

