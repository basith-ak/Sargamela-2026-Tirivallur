import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB, computeLeaderboard, logAudit } from '@/lib/data';
import { isAuthorized } from '@/lib/auth';
import { Result, News } from '@/types';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET /api/admin/results?itemId=...
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get('itemId');
    const db = await readDB(true);

    if (itemId) {
      const results = db.results.filter((r) => r.itemId === itemId);
      const item = db.items.find((i) => i.id === itemId);
      return NextResponse.json({ item, results }, { headers: NO_CACHE_HEADERS });
    }

    return NextResponse.json(db.results, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch results' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}

// POST /api/admin/results
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = await readDB(true);

    // Clear all results for an item
    if (body.action === 'clear-item-results') {
      const { itemId } = body;
      const item = db.items.find((i) => i.id === itemId);
      const count = db.results.filter((r) => r.itemId === itemId).length;

      db.results = db.results.filter((r) => r.itemId !== itemId);

      logAudit(db, 'CLEAR_ITEM_RESULTS', `Cleared ${count} result(s) for item ${item?.name || itemId}`);
      await writeDB(db);
      return NextResponse.json({ ok: true, clearedCount: count, leaderboard: computeLeaderboard(db) });
    }

    // Save full batch results for an item (Positions + Grades)
    if (body.action === 'save-item-results') {
      const { itemId, positionAssignments, gradeAssignments, itemStatus, triggerFlashNews } = body;
      const item = db.items.find((i) => i.id === itemId);

      if (!item) {
        return NextResponse.json({ error: 'Item not found' }, { status: 404 });
      }

      // 1. Remove all existing results for this item
      db.results = db.results.filter((r) => r.itemId !== itemId);

      // 2. Map of zoneId -> Result record
      const zoneResultMap = new Map<string, Result>();

      // Position assignments: [{ position: 1, zoneId: 'z01' }, ...]
      if (Array.isArray(positionAssignments)) {
        for (const pa of positionAssignments) {
          if (!pa.zoneId || !pa.position) continue;
          const existing = zoneResultMap.get(pa.zoneId);
          if (existing) {
            existing.position = pa.position;
          } else {
            zoneResultMap.set(pa.zoneId, {
              id: `r_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
              itemId,
              zoneId: pa.zoneId,
              position: pa.position,
              grade: null,
            });
          }
        }
      }

      // Grade assignments: [{ zoneId: 'z01', grade: 'A' }, ...]
      if (Array.isArray(gradeAssignments)) {
        for (const ga of gradeAssignments) {
          if (!ga.zoneId || !ga.grade) continue;
          const existing = zoneResultMap.get(ga.zoneId);
          if (existing) {
            existing.grade = ga.grade;
          } else {
            zoneResultMap.set(ga.zoneId, {
              id: `r_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
              itemId,
              zoneId: ga.zoneId,
              position: null,
              grade: ga.grade,
            });
          }
        }
      }

      // Add all new results to db.results
      Array.from(zoneResultMap.values()).forEach((res) => {
        db.results.push(res);
      });

      // 3. Update item status if requested
      if (itemStatus && ['Pending', 'Ongoing', 'Completed'].includes(itemStatus)) {
        item.status = itemStatus;
      }

      // 4. Optionally trigger flash news entry
      if (triggerFlashNews) {
        const flashNews: News = {
          id: `n_${Date.now()}`,
          title: `Results Announced: ${item.name}`,
          titleMl: `ഫലപ്രഖ്യാപനം: ${item.malayalamName || item.name}`,
          content: `Results have been announced for ${item.name} (${item.type === 'group' ? 'Group' : 'Individual'}). Check the leaderboard and details tab.`,
          contentMl: `${item.malayalamName || item.name} മത്സര ഫലം പ്രഖ്യാപിച്ചു. വിശദ വിവരങ്ങൾ സ്കോർബോർഡിൽ പരിശോധിക്കുക.`,
          isFlash: true,
          isPinned: true,
          category: 'announcement',
          createdAt: new Date().toISOString(),
        };

        // Unpin any previous flash news and prepend new one
        db.news.forEach((n) => {
          if (n.isPinned) n.isPinned = false;
        });
        db.news.unshift(flashNews);
      }

      logAudit(
        db,
        'SAVE_ITEM_RESULTS',
        `Recorded results for item ${item.name}: ${zoneResultMap.size} zone entries. Status: ${item.status}.`
      );
      await writeDB(db);

      return NextResponse.json({
        ok: true,
        savedResultsCount: zoneResultMap.size,
        leaderboard: computeLeaderboard(db),
      });
    }

    // Single result delete
    if (body.action === 'delete') {
      db.results = db.results.filter((r) => r.id !== body.id);
      await writeDB(db);
      return NextResponse.json({ ok: true, leaderboard: computeLeaderboard(db) });
    }

    // Single result add
    if (body.action === 'add') {
      const { itemId, zoneId, position, grade } = body;
      if (!itemId || !zoneId) {
        return NextResponse.json({ error: 'Item and Madrasa are required' }, { status: 400 });
      }

      // Remove existing result for this item+zone
      db.results = db.results.filter((r) => !(r.itemId === itemId && r.zoneId === zoneId));

      const newResult: Result = {
        id: `r_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        itemId,
        zoneId,
        position: position || null,
        grade: grade || null,
      };

      db.results.push(newResult);
      await writeDB(db);

      return NextResponse.json({ ok: true, result: newResult, leaderboard: computeLeaderboard(db) });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400, headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to process result' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
