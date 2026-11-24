import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB, logAudit } from '@/lib/data';
import { isAuthorized } from '@/lib/auth';
import { Category } from '@/types';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET /api/admin/categories
export async function GET() {
  try {
    const db = await readDB(true);
    const categoriesWithStats = db.categories.map((cat) => {
      const categoryItems = db.items.filter((i) => i.categoryId === cat.id);
      const categoryItemIds = new Set(categoryItems.map((i) => i.id));
      const resultCount = db.results.filter((r) => categoryItemIds.has(r.itemId)).length;

      return {
        ...cat,
        itemCount: categoryItems.length,
        resultCount,
      };
    });

    categoriesWithStats.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return NextResponse.json(categoriesWithStats, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}

// POST /api/admin/categories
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
        const cat = db.categories.find((c) => c.id === id);
        if (cat) cat.order = index + 1;
      });

      logAudit(db, 'REORDER_CATEGORIES', `Reordered ${orderedIds.length} categories`);
      await writeDB(db);
      return NextResponse.json({ ok: true });
    }

    // Toggle showTotal
    if (body.action === 'toggle-show-total') {
      const cat = db.categories.find((c) => c.id === body.id);
      if (!cat) return NextResponse.json({ error: 'Category not found' }, { status: 404 });
      cat.showTotal = !cat.showTotal;
      logAudit(db, 'TOGGLE_CATEGORY_SHOW_TOTAL', `Set showTotal=${cat.showTotal} for ${cat.name}`);
      await writeDB(db);
      return NextResponse.json({ ok: true, category: cat });
    }

    // Add or Edit Category
    const { id, name, malayalamName, order, showTotal, description } = body;
    const cleanName = (name || '').trim();

    if (!cleanName) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
    }

    // Unique name check
    const existing = db.categories.find(
      (c) => c.name.toLowerCase() === cleanName.toLowerCase() && c.id !== id
    );
    if (existing) {
      return NextResponse.json({ error: 'A category with this name already exists' }, { status: 400 });
    }

    if (id) {
      // Edit
      const cat = db.categories.find((c) => c.id === id);
      if (!cat) return NextResponse.json({ error: 'Category not found' }, { status: 404 });

      cat.name = cleanName;
      cat.malayalamName = (malayalamName || '').trim();
      if (typeof showTotal === 'boolean') cat.showTotal = showTotal;
      if (typeof order === 'number') cat.order = order;
      if (description !== undefined) cat.description = description;

      logAudit(db, 'EDIT_CATEGORY', `Updated category ${cat.name}`);
      await writeDB(db);
      return NextResponse.json({ ok: true, category: cat });
    } else {
      // Add
      const newOrder = typeof order === 'number' ? order : db.categories.length + 1;
      const newCategory: Category = {
        id: `c_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: cleanName,
        malayalamName: (malayalamName || '').trim(),
        order: newOrder,
        showTotal: !!showTotal,
        description: (description || '').trim(),
      };

      db.categories.push(newCategory);
      logAudit(db, 'ADD_CATEGORY', `Created category ${newCategory.name}`);
      await writeDB(db);
      return NextResponse.json({ ok: true, category: newCategory }, { headers: NO_CACHE_HEADERS });
    }
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to save category' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// DELETE /api/admin/categories
export async function DELETE(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await request.json();
    const db = await readDB(true);

    const catIndex = db.categories.findIndex((c) => c.id === id);
    if (catIndex === -1) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    const catName = db.categories[catIndex].name;

    // Find all items belonging to this category
    const itemsToDelete = db.items.filter((i) => i.categoryId === id);
    const itemIds = new Set(itemsToDelete.map((i) => i.id));
    const deletedResultsCount = db.results.filter((r) => itemIds.has(r.itemId)).length;

    // Remove category, items, and results
    db.categories.splice(catIndex, 1);
    db.items = db.items.filter((i) => i.categoryId !== id);
    db.results = db.results.filter((r) => !itemIds.has(r.itemId));

    logAudit(
      db,
      'DELETE_CATEGORY',
      `Deleted category ${catName}, removing ${itemsToDelete.length} item(s) and ${deletedResultsCount} result(s)`
    );
    await writeDB(db);

    return NextResponse.json({
      ok: true,
      deletedItemsCount: itemsToDelete.length,
      deletedResultsCount,
    }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to delete category' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
