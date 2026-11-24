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
const hasBlobToken = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const kvUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const kvToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const hasKv = Boolean(kvUrl && kvToken);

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
  if (hasBlobToken) return { mode: 'blob', persistent: true };
  if (hasKv) return { mode: 'kv', persistent: true };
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
      organizer: 'MSM Kozhikode South',
      status: 'Upcoming',
      totalZones: 0,
      totalCategories: 5,
      contactEmail: 'msm.kozhikodesouth@gmail.com',
      contactPhone: '+91 9876543210',
      instagramUrl: 'https://instagram.com/msmkozhikodesouth',
      youtubeUrl: 'https://youtube.com/@msmkozhikodesouth',
      bannerImage: null,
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
// 1. Vercel Blob helpers
// ---------------------------------------------------------------------------

async function blobRead(): Promise<DB | null> {
  if (!hasBlobToken) return null;
  try {
    const { list } = await import('@vercel/blob');
    const { blobs } = await list({ prefix: BLOB_DB_KEY });
    if (blobs.length === 0) return null;
    const target = blobs.find((b) => b.pathname === BLOB_DB_KEY) || blobs[0];
    const url = `${target.downloadUrl || target.url}?t=${Date.now()}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return data as DB;
  } catch (e) {
    console.warn('Vercel Blob read skipped/failed:', e);
    return null;
  }
}

async function blobWrite(data: DB): Promise<boolean> {
  if (!hasBlobToken) return false;
  try {
    const { put, list, del } = await import('@vercel/blob');
    const { blobs } = await list({ prefix: BLOB_DB_KEY });
    for (const b of blobs) {
      await del(b.url).catch(() => {});
    }
    const body = JSON.stringify(data, null, 2);
    await put(BLOB_DB_KEY, body, {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
    });
    return true;
  } catch (e) {
    console.warn('Vercel Blob write failed:', e);
    return false;
  }
}

// ---------------------------------------------------------------------------
// 2. Upstash Redis / Vercel KV REST helpers
// ---------------------------------------------------------------------------

async function kvRead(): Promise<DB | null> {
  if (!hasKv) return null;
  try {
    const res = await fetch(`${kvUrl}/get/sargamela_db`, {
      headers: { Authorization: `Bearer ${kvToken}` },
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
  if (!hasKv) return false;
  try {
    const body = JSON.stringify(data);
    const res = await fetch(`${kvUrl}/set/sargamela_db`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kvToken}`,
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
// Public API: readDB / writeDB
// ---------------------------------------------------------------------------

export async function readDB(): Promise<DB> {
  const now = Date.now();
  if (memoryCache && now - memoryCacheTimestamp < CACHE_TTL_MS) {
    return memoryCache;
  }

  let dbData: DB | null = null;

  if (isVercel) {
    // 1. Try Vercel Blob if token available
    if (hasBlobToken) {
      dbData = await blobRead();
    }

    // 2. Try Upstash / Vercel KV if configured
    if (!dbData && hasKv) {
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
    if (!dbData) {
      dbData = readBundledSeed();
      try {
        fs.writeFileSync(TMP_DB_PATH, JSON.stringify(dbData, null, 2), 'utf-8');
      } catch (e) {
        console.warn('Could not write seed to /tmp:', e);
      }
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

export async function writeDB(data: DB): Promise<void> {
  const migrated = ensureMigration(data);
  memoryCache = migrated;
  memoryCacheTimestamp = Date.now();

  if (isVercel) {
    // Write to /tmp (always writable in AWS Lambda / Vercel serverless)
    try {
      fs.writeFileSync(TMP_DB_PATH, JSON.stringify(migrated, null, 2), 'utf-8');
    } catch (err) {
      console.warn('Failed writing to /tmp/sargamela_db.json:', err);
    }

    // If Blob storage configured, also save to Blob
    if (hasBlobToken) {
      await blobWrite(migrated).catch((err) => {
        console.warn('Blob sync failed:', err);
      });
    }

    // If KV configured, also save to KV
    if (hasKv) {
      await kvWrite(migrated).catch((err) => {
        console.warn('KV sync failed:', err);
      });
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
      const result = results.find(
        (r) => r.itemId === item.id && r.zoneId === zone.id
      );
      if (!result) return { points: null, position: null, grade: null };

      const points = calculatePointsForResult(result, item, scoringConfig);
      return {
        points: points > 0 ? points : null,
        position: result.position ?? null,
        grade: result.grade ?? null,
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
