import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB, computeLeaderboard, logAudit } from '@/lib/data';
import { Zone } from '@/types';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'sargamela2026';

function checkAuth(request: NextRequest): boolean {
  return request.headers.get('x-admin-password') === ADMIN_PASSWORD;
}

// GET /api/admin/zones - list all zones with result count & points
export async function GET(request: NextRequest) {
  try {
    const db = readDB();
    const leaderboard = computeLeaderboard(db, true);
    const scoreMap = new Map(leaderboard.map((l) => [l.zone.id, l.totalPoints]));

    const zonesWithStats = db.zones.map((zone) => {
      const resultCount = db.results.filter((r) => r.zoneId === zone.id).length;
      return {
        ...zone,
        resultCount,
        totalPoints: scoreMap.get(zone.id) || 0,
      };
    });

    zonesWithStats.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    return NextResponse.json(zonesWithStats);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch zones' }, { status: 500 });
  }
}

// POST /api/admin/zones - Add or Edit zone, or reorder
export async function POST(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = readDB();

    // Reorder action
    if (body.action === 'reorder') {
      const { orderedIds } = body as { orderedIds: string[] };
      if (!Array.isArray(orderedIds)) {
        return NextResponse.json({ error: 'Invalid orderedIds' }, { status: 400 });
      }

      orderedIds.forEach((id, index) => {
        const zone = db.zones.find((z) => z.id === id);
        if (zone) zone.order = index + 1;
      });

      writeDB(db);
      logAudit(db, 'REORDER_ZONES', `Reordered ${orderedIds.length} zones`);
      return NextResponse.json({ ok: true });
    }

    // Toggle active
    if (body.action === 'toggle-active') {
      const zone = db.zones.find((z) => z.id === body.id);
      if (!zone) return NextResponse.json({ error: 'Zone not found' }, { status: 404 });
      zone.active = !zone.active;
      writeDB(db);
      logAudit(db, 'TOGGLE_ZONE_ACTIVE', `Toggled ${zone.displayName || zone.name} active=${zone.active}`);
      return NextResponse.json({ ok: true, zone });
    }

    // Add or Edit Zone
    const { id, name, displayName, malayalamName, active, order, color, logo } = body;
    const cleanName = (name || '').trim().toLowerCase();

    if (!cleanName) {
      return NextResponse.json({ error: 'Zone name is required' }, { status: 400 });
    }

    // Unique name check
    const existing = db.zones.find((z) => z.name.toLowerCase() === cleanName && z.id !== id);
    if (existing) {
      return NextResponse.json({ error: 'A zone with this name already exists' }, { status: 400 });
    }

    if (id) {
      // Edit
      const zone = db.zones.find((z) => z.id === id);
      if (!zone) return NextResponse.json({ error: 'Zone not found' }, { status: 404 });

      zone.name = cleanName;
      zone.displayName = (displayName || name).trim();
      zone.malayalamName = (malayalamName || '').trim();
      if (typeof active === 'boolean') zone.active = active;
      if (typeof order === 'number') zone.order = order;
      if (color !== undefined) zone.color = color;
      if (logo !== undefined) zone.logo = logo;

      writeDB(db);
      logAudit(db, 'EDIT_ZONE', `Updated zone ${zone.displayName}`);
      return NextResponse.json({ ok: true, zone });
    } else {
      // Add
      const newOrder = typeof order === 'number' ? order : db.zones.length + 1;
      const newZone: Zone = {
        id: `z_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: cleanName,
        displayName: (displayName || name).trim(),
        malayalamName: (malayalamName || '').trim(),
        active: active !== false,
        order: newOrder,
        color: color || '#C93044',
        logo: logo || '',
      };

      db.zones.push(newZone);
      writeDB(db);
      logAudit(db, 'ADD_ZONE', `Created zone ${newZone.displayName}`);
      return NextResponse.json({ ok: true, zone: newZone });
    }
  } catch (error) {
    console.error('Zone save error:', error);
    return NextResponse.json({ error: 'Failed to save zone' }, { status: 500 });
  }
}

// DELETE /api/admin/zones
export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await request.json();
    const db = readDB();

    const zoneIndex = db.zones.findIndex((z) => z.id === id);
    if (zoneIndex === -1) {
      return NextResponse.json({ error: 'Zone not found' }, { status: 404 });
    }

    const zoneName = db.zones[zoneIndex].displayName || db.zones[zoneIndex].name;
    const deletedResultsCount = db.results.filter((r) => r.zoneId === id).length;

    // Remove zone and its results
    db.zones.splice(zoneIndex, 1);
    db.results = db.results.filter((r) => r.zoneId !== id);

    writeDB(db);
    logAudit(db, 'DELETE_ZONE', `Deleted zone ${zoneName} and ${deletedResultsCount} associated result(s)`);

    return NextResponse.json({ ok: true, deletedResultsCount });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete zone' }, { status: 500 });
  }
}
