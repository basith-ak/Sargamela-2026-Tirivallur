import { NextRequest, NextResponse } from 'next/server';
import { readDB, getCategoryMatrix } from '@/lib/data';

export async function GET(request: NextRequest) {
  try {
    const db = readDB();
    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get('category') ?? 'c01';

    // Support both 'c01' style IDs and name-based lookup
    let categoryId = categoryParam;
    if (!categoryParam.startsWith('c')) {
      const cat = db.categories.find(
        c => c.name.toLowerCase() === categoryParam.toLowerCase()
      );
      categoryId = cat?.id ?? 'c01';
    }

    const matrix = getCategoryMatrix(categoryId, db);

    return NextResponse.json({
      matrix,
      categories: db.categories,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to get details' }, { status: 500 });
  }
}

