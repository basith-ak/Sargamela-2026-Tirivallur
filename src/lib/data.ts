import path from 'path';
import fs from 'fs';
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

const DB_PATH = path.join(process.cwd(), 'src', 'lib', 'db.json');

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

  if (changed) {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to auto-migrate db.json', e);
    }
  }

  return db as DB;
}

export function readDB(): DB {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return ensureMigration(parsed);
  } catch (error) {
    console.error('Error reading DB, using defaults', error);
    return {
      eventInfo: {
        name: 'Sargamela 2026-27',
        edition: '2026-27',
        organizer: 'MSM Kozhikode South',
        status: 'Upcoming',
        totalZones: 12,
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
}

export function writeDB(data: DB): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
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
    if (!zoneScores) continue; // inactive or deleted zone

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

  // Tie-breaking:
  // 1. Total Points desc
  // 2. 1st Place counts desc
  // 3. 2nd Place counts desc
  // 4. 3rd Place counts desc
  // 5. Zone order asc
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

  // Items sorted by display order
  const items = db.items
    .filter((i) => i.categoryId === categoryId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  // Only active zones sorted by display order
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
