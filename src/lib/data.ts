import path from 'path';
import fs from 'fs';
import os from 'os';
import {
  DB,
  Zone,
  ZoneLeaderboardEntry,
  CategoryMatrix,
  PositionCounts,
  ScoringConfig,
  Item,
  Result,
} from '@/types';

import { DEFAULT_SCORING_CONFIG } from '@/lib/constants';

const isVercel = Boolean(process.env.VERCEL);

function getBlobToken(): string | null {
  return (
    process.env.BLOB_READ_WRITE_TOKEN ||
    process.env.VERCEL_BLOB_READ_WRITE_TOKEN ||
    process.env.NEXT_PUBLIC_BLOB_READ_WRITE_TOKEN ||
    null
  );
}

function hasBlobToken(): boolean {
  return Boolean(getBlobToken());
}

function getKvConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return { url, token };
  return null;
}

const BLOB_DB_KEY = 'db.json';

// In-memory cache
let memoryCache: DB | null = null;
let memoryCacheTimestamp = 0;
const CACHE_TTL_MS = 1500;

// Local / tmp file paths
const LOCAL_DB_PATH = path.join(process.cwd(), 'src', 'lib', 'db.json');
const TMP_DB_PATH = path.join(os.tmpdir(), 'sargamela_db.json');

export function getStorageInfo(): { mode: 'blob' | 'kv' | 'ephemeral' | 'local'; persistent: boolean } {
  if (!isVercel) return { mode: 'local', persistent: true };
  if (hasBlobToken()) return { mode: 'blob', persistent: true };
  if (getKvConfig()) return { mode: 'kv', persistent: true };
  return { mode: 'ephemeral', persistent: false };
}

function ensureMigration(db: any): DB {
  let changed = false;

  // Migrate scoringConfig
  if (!db.scoringConfig || !Array.isArray(db.scoringConfig.positions)) {
    db.scoringConfig = DEFAULT_SCORING_CONFIG;
    changed = true;
  }

  // Ensure zones have order & active
  if (Array.isArray(db.zones)) {
    db.zones.forEach((z: any, idx: number) => {
      if (typeof z.order !== 'number') {
        z.order = idx + 1;
        changed = true;
      }
      if (typeof z.active !== 'boolean') {
        z.active = true;
        changed = true;
      }
    });
  }

  // Ensure categories have order
  if (Array.isArray(db.categories)) {
    db.categories.forEach((c: any, idx: number) => {
      if (typeof c.order !== 'number') {
        c.order = idx + 1;
        changed = true;
      }
      if (typeof c.showTotal !== 'boolean') {
        c.showTotal = false;
        changed = true;
      }
    });
  }

  // Ensure items have order, status, gradeEligible
  if (Array.isArray(db.items)) {
    db.items.forEach((i: any, idx: number) => {
      if (typeof i.order !== 'number') {
        i.order = idx + 1;
        changed = true;
      }
      if (!i.status) {
        i.status = 'Pending';
        changed = true;
      }
      if (typeof i.gradeEligible !== 'boolean') {
        i.gradeEligible = true;
        changed = true;
      }
    });
  }

  if (!Array.isArray(db.auditLogs)) {
    db.auditLogs = [];
    changed = true;
  }

  return db as DB;
}

function getDefaultDB(): DB {
  return {
    eventInfo: {
      name: 'Sargamela 2026-27',
      edition: '2026-27',
      organizer: 'MSM VADAKARA',
      status: 'Upcoming',
      totalZones: 0,
      totalCategories: 5,
      contactEmail: 'vadakaramsm@gmail.com',
      contactPhone: '+91 97782 02879',
      instagramUrl: 'https://www.instagram.com/msm_vadakara?gwpx=OGk4MzlpemJsOWhq',
      youtubeUrl: 'https://youtube.com/@msmvadakara1516?si=XHtlk29UKK_ZtMmw',
      bannerImage: '/hero-banner.jpg',
    },
    scoringConfig: DEFAULT_SCORING_CONFIG,
    zones: [],
    categories: [],
    items: [],
    results: [],
    news: [],
    latestUpdates: [],
    auditLogs: [],
  };
}

function readBundledSeed(): DB {
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Failed to read bundled seed db.json:', err);
  }
  return getDefaultDB();
}

// ---------------------------------------------------------------------------
// 1. Vercel Blob helpers (supports both 'private' and 'public' Blob stores)
// ---------------------------------------------------------------------------

function syncTmpCache(data: DB) {
  try {
    fs.writeFileSync(TMP_DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch {}
}

function isValidDB(parsed: any): parsed is DB {
  return Boolean(parsed && typeof parsed === 'object' && Array.isArray(parsed.categories));
}

async function blobRead(): Promise<DB | null> {
  const token = getBlobToken();
  if (!token) return null;
  try {
    const { get, list } = await import('@vercel/blob');

    // 1. Fast path: read deterministic pathname directly (uses Simple Operation, avoids list() quota)
    try {
      const getRes = await get(BLOB_DB_KEY, { access: 'private', token, useCache: false });
      if (getRes && getRes.statusCode === 200 && getRes.stream) {
        const text = await new Response(getRes.stream).text();
        const parsed = JSON.parse(text);
        if (isValidDB(parsed)) {
          syncTmpCache(parsed);
          return parsed;
        }
      }
    } catch {
      // try public or list fallback
    }

    // 2. Fast path fallback: public access
    try {
      const getPubRes = await get(BLOB_DB_KEY, { access: 'public', token, useCache: false });
      if (getPubRes && getPubRes.statusCode === 200 && getPubRes.stream) {
        const text = await new Response(getPubRes.stream).text();
        const parsed = JSON.parse(text);
        if (isValidDB(parsed)) {
          syncTmpCache(parsed);
          return parsed;
        }
      }
    } catch {
      // try list fallback
    }

    // 3. Fallback: list blobs matching our key (handles non-standard URLs)
    const { blobs } = await list({ prefix: BLOB_DB_KEY, token }).catch(() => ({ blobs: [] }));
    if (!blobs || blobs.length === 0) {
      return null;
    }

    const sorted = [...blobs].sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
    const target = sorted[0];

    try {
      const resPriv = await get(target.url, { access: 'private', token, useCache: false });
      if (resPriv && resPriv.statusCode === 200 && resPriv.stream) {
        const parsed = JSON.parse(await new Response(resPriv.stream).text());
        if (isValidDB(parsed)) {
          syncTmpCache(parsed);
          return parsed;
        }
      }
    } catch {}

    try {
      const resPub = await get(target.url, { access: 'public', token, useCache: false });
      if (resPub && resPub.statusCode === 200 && resPub.stream) {
        const parsed = JSON.parse(await new Response(resPub.stream).text());
        if (isValidDB(parsed)) {
          syncTmpCache(parsed);
          return parsed;
        }
      }
    } catch {}

    // 4. Last fallback: direct HTTP fetch with token auth
    const fetchUrl = `${target.downloadUrl || target.url}?t=${Date.now()}`;
    const res = await fetch(fetchUrl, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const parsed = await res.json();
      if (isValidDB(parsed)) {
        syncTmpCache(parsed);
        return parsed;
      }
    }

    return null;
  } catch (e) {
    console.warn('Vercel Blob read skipped/failed:', e);
    return null;
  }
}

async function blobWrite(data: DB): Promise<{ ok: boolean; error?: string }> {
  const token = getBlobToken();
  if (!token) return { ok: false, error: 'Missing BLOB_READ_WRITE_TOKEN' };
  try {
    const { put } = await import('@vercel/blob');
    const body = JSON.stringify(data, null, 2);

    try {
      await put(BLOB_DB_KEY, body, {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
        token,
      });
      return { ok: true };
    } catch (privErr: any) {
      const msg = privErr?.message || String(privErr);
      // Only fallback to 'public' if the store specifically rejects 'private' access
      if (
        msg.toLowerCase().includes('public store') ||
        msg.toLowerCase().includes('cannot use private access')
      ) {
        await put(BLOB_DB_KEY, body, {
          access: 'public',
          contentType: 'application/json',
          addRandomSuffix: false,
          allowOverwrite: true,
          token,
        });
        return { ok: true };
      }
      throw privErr;
    }
  } catch (e: any) {
    const errorMsg = e?.message || String(e);
    console.warn('Vercel Blob write failed:', errorMsg);
    return { ok: false, error: errorMsg };
  }
}

// ---------------------------------------------------------------------------
// 2. Upstash Redis / Vercel KV REST helpers
// ---------------------------------------------------------------------------

async function kvRead(): Promise<DB | null> {
  const kv = getKvConfig();
  if (!kv) return null;
  try {
    const res = await fetch(`${kv.url}/get/sargamela_db`, {
      headers: { Authorization: `Bearer ${kv.token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.result) return null;
    return typeof json.result === 'string' ? JSON.parse(json.result) : json.result;
  } catch (e) {
    console.warn('KV read skipped/failed:', e);
    return null;
  }
}

async function kvWrite(data: DB): Promise<boolean> {
  const kv = getKvConfig();
  if (!kv) return false;
  try {
    const body = JSON.stringify(data);
    const res = await fetch(`${kv.url}/set/sargamela_db`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([body]),
    });
    return res.ok;
  } catch (e) {
    console.warn('KV write failed:', e);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Public API: readDB / writeDB / syncToCloud
// ---------------------------------------------------------------------------

export async function readDB(forceFresh: boolean = false): Promise<DB> {
  const now = Date.now();
  if (!forceFresh && memoryCache && now - memoryCacheTimestamp < CACHE_TTL_MS) {
    return memoryCache;
  }

  let dbData: DB | null = null;

  if (isVercel) {
    // 1. Try Vercel Blob if token available
    if (hasBlobToken()) {
      dbData = await blobRead();
    }

    // 2. Try Upstash / Vercel KV if configured
    if (!dbData && getKvConfig()) {
      dbData = await kvRead();
    }

    // 3. If no remote cloud data, try /tmp file
    if (!dbData) {
      try {
        if (fs.existsSync(TMP_DB_PATH)) {
          const raw = fs.readFileSync(TMP_DB_PATH, 'utf-8');
          dbData = JSON.parse(raw);
        }
      } catch (err) {
        console.warn('Failed reading /tmp/sargamela_db.json:', err);
      }
    }

    // 4. Fallback to bundled seed db.json
    // CRITICAL: A read path must NEVER overwrite remote persistent storage with seed data!
    if (!dbData) {
      dbData = readBundledSeed();
      syncTmpCache(dbData);
    }
  } else {
    // Local environment
    try {
      if (fs.existsSync(LOCAL_DB_PATH)) {
        const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf-8');
        dbData = JSON.parse(raw);
      } else {
        dbData = getDefaultDB();
      }
    } catch {
      dbData = getDefaultDB();
    }
  }

  const migrated = ensureMigration(dbData);
  memoryCache = migrated;
  memoryCacheTimestamp = now;
  return migrated;
}

export async function syncToCloud(): Promise<{ ok: boolean; mode: string; message: string }> {
  const current = await readDB(true);
  const info = getStorageInfo();
  if (info.mode === 'blob') {
    const res = await blobWrite(current);
    if (res.ok) {
      return { ok: true, mode: 'blob', message: 'Current data successfully saved to Vercel Blob!' };
    }
    return {
      ok: false,
      mode: 'blob',
      message: `Failed to write to Vercel Blob: ${res.error || 'Unknown error'}`,
    };
  } else if (info.mode === 'kv') {
    const success = await kvWrite(current);
    if (success) {
      return { ok: true, mode: 'kv', message: 'Current data successfully saved to KV!' };
    }
    return { ok: false, mode: 'kv', message: 'Failed to write to KV.' };
  } else {
    return {
      ok: false,
      mode: 'ephemeral',
      message: 'Cloud storage is not connected yet. Please connect your Vercel Blob store to this project.',
    };
  }
}

export async function writeDB(data: DB): Promise<void> {
  const migrated = ensureMigration(data);
  memoryCache = migrated;
  memoryCacheTimestamp = Date.now();

  if (isVercel) {
    // Write to /tmp (always writable in AWS Lambda / Vercel serverless)
    syncTmpCache(migrated);

    // If Blob storage configured, persist to Blob and fail loudly if write fails
    if (hasBlobToken()) {
      const res = await blobWrite(migrated);
      if (!res.ok) {
        throw new Error(`Failed to save to Vercel Blob: ${res.error || 'Unknown error'}`);
      }
    }

    // If KV configured, also save to KV
    if (getKvConfig()) {
      const kvOk = await kvWrite(migrated);
      if (!kvOk) {
        throw new Error('Failed to save to KV storage');
      }
    }
  } else {
    // Local dev: write to src/lib/db.json
    try {
      fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(migrated, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed writing to local db.json:', err);
    }
  }
}

export function logAudit(db: DB, action: string, details: string, user: string = 'admin') {
  if (!db.auditLogs) db.auditLogs = [];
  db.auditLogs.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    action,
    details,
    timestamp: new Date().toISOString(),
    user,
  });
  if (db.auditLogs.length > 200) {
    db.auditLogs = db.auditLogs.slice(0, 200);
  }
}

export function calculatePointsForResult(
  result: Result,
  item: Item,
  scoringConfig: ScoringConfig
): number {
  let points = 0;
  const isGroup = item.type === 'group';

  if (result.position) {
    const posConfig = scoringConfig.positions.find((p) => p.position === result.position);
    if (posConfig) {
      points += isGroup ? posConfig.groupPoints : posConfig.individualPoints;
    }
  }

  if (result.grade) {
    const gradeConfig = scoringConfig.grades.find((g) => g.grade === result.grade);
    if (gradeConfig) {
      points += isGroup ? gradeConfig.groupPoints : gradeConfig.individualPoints;
    }
  }

  return points;
}

export function computeLeaderboard(db: DB, includeInactive: boolean = false): ZoneLeaderboardEntry[] {
  const { items, results, scoringConfig } = db;
  const zones = includeInactive ? db.zones : db.zones.filter((z) => z.active !== false);

  const scoreMap: Record<
    string,
    {
      totalPoints: number;
      individual: PositionCounts;
      group: PositionCounts;
      overall: PositionCounts;
    }
  > = {};

  for (const zone of zones) {
    scoreMap[zone.id] = {
      totalPoints: 0,
      individual: { first: 0, second: 0, third: 0 },
      group: { first: 0, second: 0, third: 0 },
      overall: { first: 0, second: 0, third: 0 },
    };
  }

  for (const result of results) {
    const item = items.find((i) => i.id === result.itemId);
    if (!item) continue;
    const zoneScores = scoreMap[result.zoneId];
    if (!zoneScores) continue;

    const isGroup = item.type === 'group';
    const points = calculatePointsForResult(result, item, scoringConfig);
    zoneScores.totalPoints += points;

    if (result.position === 1) {
      zoneScores.overall.first++;
      if (isGroup) zoneScores.group.first++;
      else zoneScores.individual.first++;
    } else if (result.position === 2) {
      zoneScores.overall.second++;
      if (isGroup) zoneScores.group.second++;
      else zoneScores.individual.second++;
    } else if (result.position === 3) {
      zoneScores.overall.third++;
      if (isGroup) zoneScores.group.third++;
      else zoneScores.individual.third++;
    }
  }

  const entries: ZoneLeaderboardEntry[] = zones.map((zone) => ({
    zone,
    totalPoints: scoreMap[zone.id]?.totalPoints ?? 0,
    rank: 0,
    individual: scoreMap[zone.id]?.individual ?? { first: 0, second: 0, third: 0 },
    group: scoreMap[zone.id]?.group ?? { first: 0, second: 0, third: 0 },
    overall: scoreMap[zone.id]?.overall ?? { first: 0, second: 0, third: 0 },
  }));

  entries.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) {
      return b.totalPoints - a.totalPoints;
    }
    if (b.overall.first !== a.overall.first) {
      return b.overall.first - a.overall.first;
    }
    if (b.overall.second !== a.overall.second) {
      return b.overall.second - a.overall.second;
    }
    if (b.overall.third !== a.overall.third) {
      return b.overall.third - a.overall.third;
    }
    return (a.zone.order ?? 0) - (b.zone.order ?? 0);
  });

  entries.forEach((e, i) => {
    e.rank = i + 1;
  });

  return entries;
}

export function getCategoryMatrix(categoryId: string, db: DB): CategoryMatrix | null {
  const category = db.categories.find((c) => c.id === categoryId);
  if (!category) return null;

  const items = db.items
    .filter((i) => i.categoryId === categoryId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const zones = db.zones
    .filter((z) => z.active !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const { results, scoringConfig } = db;

  const rows = zones.map((zone) => {
    const cells = items.map((item) => {
      const itemZoneResults = results.filter(
        (r) => r.itemId === item.id && r.zoneId === zone.id
      );
      if (itemZoneResults.length === 0) return { points: null, position: null, grade: null };

      const points = itemZoneResults.reduce(
        (sum, r) => sum + calculatePointsForResult(r, item, scoringConfig),
        0
      );
      const positions = itemZoneResults
        .map((r) => r.position)
        .filter((p): p is number => typeof p === 'number' && p > 0);
      const bestPosition = positions.length > 0 ? Math.min(...positions) : null;
      const grade = itemZoneResults.find((r) => r.grade)?.grade ?? null;

      return {
        points: points > 0 ? points : null,
        position: bestPosition,
        grade,
      };
    });

    const total = cells.reduce((sum, c) => sum + (c.points ?? 0), 0);
    return { zone, cells, total };
  });

  if (category.showTotal) {
    rows.sort((a, b) => b.total - a.total);
  }

  return { category, items, rows };
}
