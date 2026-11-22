import { NextRequest, NextResponse } from 'next/server';
import { readDB, writeDB } from '@/lib/data';
import { News } from '@/types';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'sargamela2026';

function checkAuth(request: NextRequest): boolean {
  return request.headers.get('x-admin-password') === ADMIN_PASSWORD;
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const db = readDB();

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
  writeDB(db);

  return NextResponse.json({ ok: true, news });
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const db = readDB();

  db.news = db.news.filter(n => n.id !== body.id);
  writeDB(db);

  return NextResponse.json({ ok: true });
}

