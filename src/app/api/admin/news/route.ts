import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB } from '@/lib/data';
import { isAuthorized } from '@/lib/auth';
import { News } from '@/types';

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const db = await readDB();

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

  return NextResponse.json({ ok: true, news });
}

export async function DELETE(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const db = await readDB();

  db.news = db.news.filter(n => n.id !== body.id);
  await writeDB(db);

  return NextResponse.json({ ok: true });
}
