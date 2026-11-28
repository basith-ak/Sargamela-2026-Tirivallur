import fs from 'fs';
import os from 'os';
import path from 'path';

export interface DailyVisitorStat {
  visits: number;
  uniqueVisitors: number;
  pageViews: number;
}

export interface VisitorData {
  totalUniqueVisitors: number;
  totalVisits: number;
  totalPageViews: number;
  daily: Record<string, DailyVisitorStat>;
  pages: Record<string, number>;
  recentVisitors: Record<string, number>; // visitorId -> lastSeenMs
  lastUpdated: string;
}

export interface VisitorSummary {
  totalUniqueVisitors: number;
  totalVisits: number;
  totalPageViews: number;
  todayVisitors: number;
  todayVisits: number;
  todayPageViews: number;
  activeNow: number;
  dailyHistory: Array<{
    date: string;
    visits: number;
    uniqueVisitors: number;
    pageViews: number;
  }>;
  topPages: Array<{
    path: string;
    label: string;
    views: number;
  }>;
  lastUpdated: string;
}

const isVercel = Boolean(process.env.VERCEL);
const BLOB_VISITORS_KEY = 'visitors.json';
const LOCAL_VISITORS_PATH = path.join(os.tmpdir(), 'sargamela_visitors.json');

const ACTIVE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RECENT_RETENTION_MS = 48 * 60 * 60 * 1000; // 48 hours

function getBlobToken(): string | null {
  return (
    process.env.BLOB_READ_WRITE_TOKEN ||
    process.env.VERCEL_BLOB_READ_WRITE_TOKEN ||
    process.env.NEXT_PUBLIC_BLOB_READ_WRITE_TOKEN ||
    null
  );
}

export function getISTDateKey(tsMs: number = Date.now()): string {
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  return new Date(tsMs + istOffsetMs).toISOString().slice(0, 10);
}

function getDefaultVisitorData(): VisitorData {
  return {
    totalUniqueVisitors: 0,
    totalVisits: 0,
    totalPageViews: 0,
    daily: {},
    pages: {},
    recentVisitors: {},
    lastUpdated: new Date().toISOString(),
  };
}

function normalizeVisitorData(raw: any): VisitorData {
  if (!raw || typeof raw !== 'object') return getDefaultVisitorData();
  return {
    totalUniqueVisitors: typeof raw.totalUniqueVisitors === 'number' ? raw.totalUniqueVisitors : 0,
    totalVisits: typeof raw.totalVisits === 'number' ? raw.totalVisits : 0,
    totalPageViews: typeof raw.totalPageViews === 'number' ? raw.totalPageViews : 0,
    daily: raw.daily && typeof raw.daily === 'object' ? raw.daily : {},
    pages: raw.pages && typeof raw.pages === 'object' ? raw.pages : {},
    recentVisitors: raw.recentVisitors && typeof raw.recentVisitors === 'object' ? raw.recentVisitors : {},
    lastUpdated: typeof raw.lastUpdated === 'string' ? raw.lastUpdated : new Date().toISOString(),
  };
}

async function readFromBlob(): Promise<VisitorData | null> {
  const token = getBlobToken();
  if (!token) return null;
  try {
    const { get } = await import('@vercel/blob');
    for (const access of ['private', 'public'] as const) {
      try {
        const res = await get(BLOB_VISITORS_KEY, { access, token, useCache: false });
        if (res && res.statusCode === 200 && res.stream) {
          const text = await new Response(res.stream).text();
          return normalizeVisitorData(JSON.parse(text));
        }
      } catch {
        // try next access mode
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function writeToBlob(data: VisitorData): Promise<boolean> {
  const token = getBlobToken();
  if (!token) return false;
  try {
    const { put } = await import('@vercel/blob');
    const body = JSON.stringify(data);
    try {
      await put(BLOB_VISITORS_KEY, body, {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
        token,
      });
      return true;
    } catch (privErr: any) {
      const msg = (privErr?.message || String(privErr)).toLowerCase();
      if (msg.includes('public store') || msg.includes('cannot use private access')) {
        await put(BLOB_VISITORS_KEY, body, {
          access: 'public',
          contentType: 'application/json',
          addRandomSuffix: false,
          allowOverwrite: true,
          token,
        });
        return true;
      }
      return false;
    }
  } catch {
    return false;
  }
}

function readFromLocal(): VisitorData {
  try {
    if (fs.existsSync(LOCAL_VISITORS_PATH)) {
      const raw = fs.readFileSync(LOCAL_VISITORS_PATH, 'utf-8');
      return normalizeVisitorData(JSON.parse(raw));
    }
  } catch {}
  return getDefaultVisitorData();
}

function writeToLocal(data: VisitorData): void {
  try {
    fs.writeFileSync(LOCAL_VISITORS_PATH, JSON.stringify(data), 'utf-8');
  } catch {}
}

export async function readVisitorData(): Promise<VisitorData> {
  if (isVercel && getBlobToken()) {
    const blobData = await readFromBlob();
    if (blobData) {
      writeToLocal(blobData);
      return blobData;
    }
  }
  return readFromLocal();
}

async function writeVisitorData(data: VisitorData): Promise<void> {
  writeToLocal(data);
  if (isVercel && getBlobToken()) {
    await writeToBlob(data);
  }
}

function normalizePagePath(rawPath: string): string {
  const clean = (rawPath || '/').split('?')[0].trim() || '/';
  if (clean === '/' || clean === '/scores' || clean === '/details' || clean === '/news' || clean === '/display') {
    return clean;
  }
  return '/';
}

const PAGE_LABELS: Record<string, string> = {
  '/': 'Home Page',
  '/scores': 'Scores / Leaderboard',
  '/details': 'Details Matrix',
  '/news': 'News & Updates',
  '/display': 'Big Screen Display',
};

export async function recordVisitorHit(params: {
  visitorId: string;
  isNewVisitor: boolean;
  isNewSession: boolean;
  path: string;
  isHeartbeat?: boolean;
}): Promise<void> {
  const { visitorId, isNewVisitor, isNewSession, path: rawPath, isHeartbeat } = params;
  if (!visitorId) return;

  const now = Date.now();
  const todayKey = getISTDateKey(now);
  const data = await readVisitorData();

  // Prune old entries in recentVisitors (>48h) and keep only recent 30 days of daily stats
  const prunedRecent: Record<string, number> = {};
  for (const [vid, ts] of Object.entries(data.recentVisitors)) {
    if (typeof ts === 'number' && now - ts < RECENT_RETENTION_MS) {
      prunedRecent[vid] = ts;
    }
  }

  const prevLastSeen = prunedRecent[visitorId];
  const alreadySeenToday = typeof prevLastSeen === 'number' && getISTDateKey(prevLastSeen) === todayKey;

  if (!data.daily[todayKey]) {
    data.daily[todayKey] = { visits: 0, uniqueVisitors: 0, pageViews: 0 };
  }

  if (isNewVisitor && !prevLastSeen) {
    data.totalUniqueVisitors += 1;
  } else if (data.totalUniqueVisitors === 0) {
    data.totalUniqueVisitors = 1;
  }

  if (!alreadySeenToday) {
    data.daily[todayKey].uniqueVisitors += 1;
  }

  if (isNewSession) {
    data.totalVisits += 1;
    data.daily[todayKey].visits += 1;
  }

  if (!isHeartbeat) {
    const pagePath = normalizePagePath(rawPath);
    data.totalPageViews += 1;
    data.daily[todayKey].pageViews += 1;
    data.pages[pagePath] = (data.pages[pagePath] || 0) + 1;
  }

  prunedRecent[visitorId] = now;
  data.recentVisitors = prunedRecent;
  data.lastUpdated = new Date(now).toISOString();

  // Keep last 30 daily entries
  const dailyKeys = Object.keys(data.daily).sort();
  if (dailyKeys.length > 30) {
    for (const oldKey of dailyKeys.slice(0, dailyKeys.length - 30)) {
      delete data.daily[oldKey];
    }
  }

  await writeVisitorData(data);
}

export async function getVisitorSummary(): Promise<VisitorSummary> {
  const data = await readVisitorData();
  const now = Date.now();
  const todayKey = getISTDateKey(now);
  const todayStat = data.daily[todayKey] || { visits: 0, uniqueVisitors: 0, pageViews: 0 };

  let activeNow = 0;
  for (const ts of Object.values(data.recentVisitors)) {
    if (typeof ts === 'number' && now - ts <= ACTIVE_WINDOW_MS) {
      activeNow += 1;
    }
  }

  const dailyHistory = Object.entries(data.daily)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 7)
    .map(([date, stat]) => ({
      date,
      visits: stat.visits || 0,
      uniqueVisitors: stat.uniqueVisitors || 0,
      pageViews: stat.pageViews || 0,
    }));

  const topPages = Object.entries(PAGE_LABELS)
    .map(([p, label]) => ({
      path: p,
      label,
      views: data.pages[p] || 0,
    }))
    .sort((a, b) => b.views - a.views);

  return {
    totalUniqueVisitors: Math.max(data.totalUniqueVisitors, todayStat.uniqueVisitors),
    totalVisits: data.totalVisits,
    totalPageViews: data.totalPageViews,
    todayVisitors: todayStat.uniqueVisitors,
    todayVisits: todayStat.visits,
    todayPageViews: todayStat.pageViews,
    activeNow,
    dailyHistory,
    topPages,
    lastUpdated: data.lastUpdated,
  };
}

export async function resetVisitorStats(): Promise<VisitorSummary> {
  const empty = getDefaultVisitorData();
  await writeVisitorData(empty);
  return getVisitorSummary();
}
