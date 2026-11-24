import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB, computeLeaderboard, logAudit } from '@/lib/data';
import { isAuthorized } from '@/lib/auth';
import { ScoringConfig } from '@/types';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET /api/admin/scoring
export async function GET() {
  try {
    const db = await readDB(true);
    return NextResponse.json(db.scoringConfig, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch scoring config' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}

// POST /api/admin/scoring
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as ScoringConfig;
    const db = await readDB(true);

    if (!body || !Array.isArray(body.positions) || !Array.isArray(body.grades)) {
      return NextResponse.json({ error: 'Invalid scoring config structure' }, { status: 400 });
    }

    // Validate positions
    const cleanPositions = body.positions.map((p, idx) => ({
      position: typeof p.position === 'number' ? p.position : idx + 1,
      label: p.label || `${p.position || idx + 1} Place`,
      groupPoints: Number(p.groupPoints) || 0,
      individualPoints: Number(p.individualPoints) || 0,
    }));

    // Validate grades
    const cleanGrades = body.grades.map((g) => ({
      grade: (g.grade || '').trim().toUpperCase(),
      color: g.color || '#16a34a',
      groupPoints: Number(g.groupPoints) || 0,
      individualPoints: Number(g.individualPoints) || 0,
    })).filter((g) => g.grade.length > 0);

    db.scoringConfig = {
      positions: cleanPositions,
      grades: cleanGrades,
    };

    // Recalculate leaderboard
    const newLeaderboard = computeLeaderboard(db);

    logAudit(
      db,
      'UPDATE_SCORING_CONFIG',
      `Updated scoring config: ${cleanPositions.length} positions, ${cleanGrades.length} grades. Recalculated all leaderboard totals.`
    );
    await writeDB(db);

    return NextResponse.json({
      ok: true,
      scoringConfig: db.scoringConfig,
      leaderboard: newLeaderboard,
    }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to save scoring config' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
