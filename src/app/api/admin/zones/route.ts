import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB, computeLeaderboard, logAudit } from '@/lib/data';
import { isAuthorized } from '@/lib/auth';
import { Zone } from '@/types';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET /api/admin/zones - list all zones with result count & points
export async function GET() {
  try {
    const db = await readDB(true);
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

    return NextResponse.json(zonesWithStats, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch zones' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}

// POST /api/admin/zones - Add or Edit zone, or reorder
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = await readDB(true);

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

      logAudit(db, 'REORDER_ZONES', `Reordered ${orderedIds.length} zones`);
      await writeDB(db);
      return NextResponse.json({ ok: true });
    }

    // Toggle active
    if (body.action === 'toggle-active') {
      const zone = db.zones.find((z) => z.id === body.id);
      if (!zone) return NextResponse.json({ error: 'Madrasa not found' }, { status: 404 });
      zone.active = !zone.active;
      logAudit(db, 'TOGGLE_ZONE_ACTIVE', `Toggled ${zone.displayName || zone.name} active=${zone.active}`);
      await writeDB(db);
      return NextResponse.json({ ok: true, zone });
    }

    // Add or Edit Madrasa
    const { id, name, displayName, malayalamName, active, order, color, logo } = body;
    const cleanName = (name || '').trim().toLowerCase();

    if (!cleanName) {
      return NextResponse.json({ error: 'Madrasa name is required' }, { status: 400 });
    }

    // Unique name check
    const existing = db.zones.find((z) => z.name.toLowerCase() === cleanName && z.id !== id);
    if (existing) {
      return NextResponse.json({ error: 'A madrasa with this name already exists' }, { status: 400 });
    }

    if (id) {
      // Edit
      const zone = db.zones.find((z) => z.id === id);
      if (!zone) return NextResponse.json({ error: 'Madrasa not found' }, { status: 404 });

      zone.name = cleanName;
      zone.displayName = (displayName || name).trim();
      zone.malayalamName = (malayalamName || '').trim();
      if (typeof active === 'boolean') zone.active = active;
      if (typeof order === 'number') zone.order = order;
      if (color !== undefined) zone.color = color;
      if (logo !== undefined) zone.logo = logo;

      logAudit(db, 'EDIT_ZONE', `Updated madrasa ${zone.displayName}`);
      await writeDB(db);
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
      logAudit(db, 'ADD_ZONE', `Created madrasa ${newZone.displayName}`);
      await writeDB(db);
      return NextResponse.json({ ok: true, zone: newZone }, { headers: NO_CACHE_HEADERS });
    }
  } catch (error: any) {
    console.error('Madrasa save error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to save madrasa' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// DELETE /api/admin/zones
export async function DELETE(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = await readDB(true);

    // Support clearing all madrasas & results at once
    if (body.clearAll === true) {
      const madrasaCount = db.zones.length;
      const resultCount = db.results.length;
      db.zones = [];
      db.results = [];
      if (db.eventInfo) {
        db.eventInfo.totalZones = 0;
      }

      logAudit(db, 'CLEAR_ALL_ZONES', `Cleared all ${madrasaCount} madrasas and ${resultCount} results`);
      await writeDB(db);
      return NextResponse.json({ ok: true, clearedMadrasas: madrasaCount, clearedResults: resultCount });
    }

    const { id } = body;
    const zoneIndex = db.zones.findIndex((z) => z.id === id);
    if (zoneIndex === -1) {
      return NextResponse.json({ error: 'Madrasa not found' }, { status: 404 });
    }

    const zoneName = db.zones[zoneIndex].displayName || db.zones[zoneIndex].name;
    const deletedResultsCount = db.results.filter((r) => r.zoneId === id).length;

    // Remove zone and its results
    db.zones.splice(zoneIndex, 1);
    db.results = db.results.filter((r) => r.zoneId !== id);

    logAudit(db, 'DELETE_ZONE', `Deleted madrasa ${zoneName} and ${deletedResultsCount} associated result(s)`);
    await writeDB(db);

    return NextResponse.json({ ok: true, deletedResultsCount }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to delete madrasa' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
