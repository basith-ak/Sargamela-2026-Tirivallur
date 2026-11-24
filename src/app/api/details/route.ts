import { NextRequest, NextResponse } from 'next/server';
import { readDB, getCategoryMatrix } from '@/lib/data';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const db = await readDB();
    const sortedCategories = [...db.categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get('category') || (sortedCategories[0]?.id ?? 'c01');

    // Support both 'c01' style IDs and name-based lookup
    let categoryId = categoryParam;
    const catMatch = sortedCategories.find(
      (c) => c.id === categoryParam || c.name.toLowerCase() === categoryParam.toLowerCase()
    );
    if (catMatch) {
      categoryId = catMatch.id;
    } else if (sortedCategories.length > 0) {
      categoryId = sortedCategories[0].id;
    }

    const matrix = getCategoryMatrix(categoryId, db);

    return NextResponse.json({
      matrix,
      categories: sortedCategories,
    }, {
      headers: NO_CACHE_HEADERS,
    });
  } catch (error) {
    console.error('API /api/details error:', error);
    return NextResponse.json({ error: 'Failed to get details' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}
