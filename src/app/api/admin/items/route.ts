import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB, logAudit } from '@/lib/data';
import { isAuthorized } from '@/lib/auth';
import { Item } from '@/types';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET /api/admin/items
export async function GET(request: NextRequest) {
  try {
    const db = await readDB(true);
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categoryId');
    const type = searchParams.get('type');

    let items = [...db.items];
    if (categoryId && categoryId !== 'all') {
      items = items.filter((i) => i.categoryId === categoryId);
    }
    if (type && type !== 'all') {
      items = items.filter((i) => i.type === type);
    }

    const itemsWithStats = items.map((item) => {
      const resultCount = db.results.filter((r) => r.itemId === item.id).length;
      const category = db.categories.find((c) => c.id === item.categoryId);
      return {
        ...item,
        categoryName: category?.name || 'Unknown',
        resultCount,
      };
    });

    itemsWithStats.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return NextResponse.json(itemsWithStats, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch items' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}

// POST /api/admin/items
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = await readDB(true);

    // Duplicate Item
    if (body.action === 'duplicate') {
      const sourceItem = db.items.find((i) => i.id === body.id);
      if (!sourceItem) return NextResponse.json({ error: 'Item not found' }, { status: 404 });

      const newItem: Item = {
        ...sourceItem,
        id: `i_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: `${sourceItem.name} (Copy)`,
        malayalamName: sourceItem.malayalamName ? `${sourceItem.malayalamName} (പകർപ്പ്)` : '',
        order: db.items.length + 1,
        status: 'Pending',
      };

      db.items.push(newItem);
      logAudit(db, 'DUPLICATE_ITEM', `Duplicated item ${sourceItem.name} as ${newItem.name}`);
      await writeDB(db);
      return NextResponse.json({ ok: true, item: newItem });
    }

    // Reorder Items
    if (body.action === 'reorder') {
      const { orderedIds } = body as { orderedIds: string[] };
      if (!Array.isArray(orderedIds)) {
        return NextResponse.json({ error: 'Invalid orderedIds' }, { status: 400 });
      }

      orderedIds.forEach((id, index) => {
        const item = db.items.find((i) => i.id === id);
        if (item) item.order = index + 1;
      });

      logAudit(db, 'REORDER_ITEMS', `Reordered ${orderedIds.length} items`);
      await writeDB(db);
      return NextResponse.json({ ok: true });
    }

    // Bulk Import CSV
    if (body.action === 'import-csv') {
      const { csvText, defaultCategoryId } = body;
      if (!csvText || typeof csvText !== 'string') {
        return NextResponse.json({ error: 'CSV text is required' }, { status: 400 });
      }

      const lines = csvText.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
      let importedCount = 0;

      // Detect if first line is header
      let startIdx = 0;
      if (lines[0].toLowerCase().includes('name') || lines[0].toLowerCase().includes('category')) {
        startIdx = 1;
      }

      for (let i = startIdx; i < lines.length; i++) {
        const parts = lines[i].split(',').map((p) => p.trim());
        if (parts.length < 1 || !parts[0]) continue;

        const name = parts[0];
        const malayalamName = parts[1] || '';
        const catInput = parts[2] || defaultCategoryId || (db.categories[0]?.id ?? '');
        const typeInput = (parts[3] || 'individual').toLowerCase();
        const stage = parts[4] || '';
        const scheduledAt = parts[5] || '';

        // Match category by ID or name
        let matchedCat = db.categories.find(
          (c) => c.id === catInput || c.name.toLowerCase() === catInput.toLowerCase()
        );
        const finalCatId = matchedCat?.id || defaultCategoryId || db.categories[0]?.id || 'c01';

        const newItem: Item = {
          id: `i_${Date.now()}_${Math.random().toString(36).substring(2, 6)}_${i}`,
          categoryId: finalCatId,
          name,
          malayalamName,
          type: typeInput === 'group' ? 'group' : 'individual',
          stage,
          scheduledAt,
          order: db.items.length + 1,
          status: 'Pending',
          gradeEligible: true,
        };

        db.items.push(newItem);
        importedCount++;
      }

      logAudit(db, 'IMPORT_CSV_ITEMS', `Imported ${importedCount} items via CSV`);
      await writeDB(db);
      return NextResponse.json({ ok: true, importedCount });
    }

    // Add or Edit Item
    const { id, categoryId, name, malayalamName, type, stage, scheduledAt, order, status, gradeEligible } = body;
    const cleanName = (name || '').trim();

    if (!cleanName) {
      return NextResponse.json({ error: 'Item name is required' }, { status: 400 });
    }

    if (!categoryId) {
      return NextResponse.json({ error: 'Category is required' }, { status: 400 });
    }

    if (id) {
      // Edit
      const item = db.items.find((i) => i.id === id);
      if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 });

      item.name = cleanName;
      item.malayalamName = (malayalamName || '').trim();
      item.categoryId = categoryId;
      item.type = type === 'group' ? 'group' : 'individual';
      if (stage !== undefined) item.stage = stage;
      if (scheduledAt !== undefined) item.scheduledAt = scheduledAt;
      if (typeof order === 'number') item.order = order;
      if (status) item.status = status;
      if (typeof gradeEligible === 'boolean') item.gradeEligible = gradeEligible;

      logAudit(db, 'EDIT_ITEM', `Updated item ${item.name}`);
      await writeDB(db);
      return NextResponse.json({ ok: true, item });
    } else {
      // Add
      const newOrder = typeof order === 'number' ? order : db.items.length + 1;
      const newItem: Item = {
        id: `i_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        categoryId,
        name: cleanName,
        malayalamName: (malayalamName || '').trim(),
        type: type === 'group' ? 'group' : 'individual',
        stage: stage || '',
        scheduledAt: scheduledAt || '',
        order: newOrder,
        status: status || 'Pending',
        gradeEligible: gradeEligible !== false,
      };

      db.items.push(newItem);
      logAudit(db, 'ADD_ITEM', `Created item ${newItem.name}`);
      await writeDB(db);
      return NextResponse.json({ ok: true, item: newItem }, { headers: NO_CACHE_HEADERS });
    }
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to save item' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// DELETE /api/admin/items
export async function DELETE(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await request.json();
    const db = await readDB(true);

    const itemIndex = db.items.findIndex((i) => i.id === id);
    if (itemIndex === -1) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const itemName = db.items[itemIndex].name;
    const deletedResultsCount = db.results.filter((r) => r.itemId === id).length;

    db.items.splice(itemIndex, 1);
    db.results = db.results.filter((r) => r.itemId !== id);

    logAudit(db, 'DELETE_ITEM', `Deleted item ${itemName} and ${deletedResultsCount} associated result(s)`);
    await writeDB(db);

    return NextResponse.json({ ok: true, deletedResultsCount }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to delete item' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
