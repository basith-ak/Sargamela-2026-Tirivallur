import path from 'path';
import fs from 'fs';
import {
  DB,
  Zone,
  ZoneLeaderboardEntry,
  CategoryMatrix,
  PositionCounts,
} from '@/types';

const DB_PATH = path.join(process.cwd(), 'src', 'lib', 'db.json');

export function readDB(): DB {
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw) as DB;
}

export function writeDB(data: DB): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

export function computeLeaderboard(db: DB): ZoneLeaderboardEntry[] {
  const { zones, items, results, pointSystem } = db;

  const scoreMap: Record<string, {
    totalPoints: number;
    individual: PositionCounts;
    group: PositionCounts;
    overall: PositionCounts;
  }> = {};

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
    const zone = scoreMap[result.zoneId];
    if (!zone) continue;

    const isGroup = item.type === 'group';
    const pts = isGroup ? pointSystem.group : pointSystem.individual;

    let pointsEarned = 0;
    let posKey: 'first' | 'second' | 'third' | null = null;

    if (result.position === 1) { pointsEarned = pts.first; posKey = 'first'; }
    else if (result.position === 2) { pointsEarned = pts.second; posKey = 'second'; }
    else if (result.position === 3) { pointsEarned = pts.third; posKey = 'third'; }

    zone.totalPoints += pointsEarned;
    if (posKey) {
      zone.overall[posKey]++;
      if (isGroup) zone.group[posKey]++;
      else zone.individual[posKey]++;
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

  entries.sort((a, b) => b.totalPoints - a.totalPoints);
  entries.forEach((e, i) => { e.rank = i + 1; });

  return entries;
}

export function getCategoryMatrix(categoryId: string, db: DB): CategoryMatrix | null {
  const category = db.categories.find((c) => c.id === categoryId);
  if (!category) return null;

  const items = db.items.filter((i) => i.categoryId === categoryId);
  const { results, zones, pointSystem } = db;

  const rows = zones.map((zone) => {
    const cells = items.map((item) => {
      const result = results.find(
        (r) => r.itemId === item.id && r.zoneId === zone.id
      );
      if (!result) return { points: null, position: null };

      const isGroup = item.type === 'group';
      const pts = isGroup ? pointSystem.group : pointSystem.individual;
      let points = 0;
      if (result.position === 1) points = pts.first;
      else if (result.position === 2) points = pts.second;
      else if (result.position === 3) points = pts.third;

      return { points, position: result.position };
    });

    const total = cells.reduce((sum, c) => sum + (c.points ?? 0), 0);
    return { zone, cells, total };
  });

  if (category.showTotal) {
    rows.sort((a, b) => b.total - a.total);
  }

  return { category, items, rows };
}

