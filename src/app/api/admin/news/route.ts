import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB } from '@/lib/data';
import { isAuthorized } from '@/lib/auth';
import { News } from '@/types';
import { NO_CACHE_HEADERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_CACHE_HEADERS });
  }

  try {
    const body = await request.json();
    const db = await readDB(true);

    const news: News = {
      id: `n${Date.now()}`,
      title: body.title ?? '',
      titleMl: body.titleMl ?? '',
      content: body.content ?? '',
      contentMl: body.contentMl ?? '',
      isFlash: body.isFlash ?? false,
      isPinned: body.isFlash ?? false,
      category: body.category ?? 'general',
      createdAt: new Date().toISOString(),
    };

    db.news.unshift(news);
    await writeDB(db);

    return NextResponse.json({ ok: true, news }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to save news' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_CACHE_HEADERS });
  }

  try {
    const body = await request.json();
    const db = await readDB(true);

    db.news = db.news.filter(n => n.id !== body.id);
    await writeDB(db);

    return NextResponse.json({ ok: true }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to delete news' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
