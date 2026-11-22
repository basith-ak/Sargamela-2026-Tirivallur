import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB, computeLeaderboard } from '@/lib/data';
import { Result } from '@/types';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'sargamela2026';

function checkAuth(request: NextRequest): boolean {
  const pwd = request.headers.get('x-admin-password');
  return pwd === ADMIN_PASSWORD;
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const db = readDB();

  if (body.action === 'delete') {
    db.results = db.results.filter(r => r.id !== body.id);
    writeDB(db);
    return NextResponse.json({ ok: true, leaderboard: computeLeaderboard(db) });
  }

  if (body.action === 'add') {
    const { itemId, zoneId, position } = body;

    if (!itemId || !zoneId || ![1, 2, 3].includes(position)) {
      return NextResponse.json({ error: 'Invalid data' }, { status: 400 });
    }

    // Check if item exists
    const item = db.items.find(i => i.id === itemId);
    if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 400 });

    // Check if zone exists
    const zone = db.zones.find(z => z.id === zoneId);
    if (!zone) return NextResponse.json({ error: 'Zone not found' }, { status: 400 });

    // Remove existing result for this item+zone (only one position per zone per item)
    db.results = db.results.filter(r => !(r.itemId === itemId && r.zoneId === zoneId));

    // Also remove existing result for this item+position (only one zone per position per item)
    db.results = db.results.filter(r => !(r.itemId === itemId && r.position === position));

    const newResult: Result = {
      id: `r${Date.now()}`,
      itemId,
      zoneId,
      position,
    };

    db.results.push(newResult);
    writeDB(db);

    return NextResponse.json({ ok: true, result: newResult, leaderboard: computeLeaderboard(db) });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}

