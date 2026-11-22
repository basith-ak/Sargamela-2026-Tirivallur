export interface Zone {
  id: string;
  name: string;
  displayName: string;
  malayalamName?: string;
}

export interface Category {
  id: string;
  name: string;
  malayalamName: string;
  ageGroup: string;
  showTotal: boolean;
}

export interface Item {
  id: string;
  categoryId: string;
  name: string;
  malayalamName: string;
  type: 'individual' | 'group';
}

export interface Result {
  id: string;
  itemId: string;
  zoneId: string;
  position: 1 | 2 | 3;
}

export interface News {
  id: string;
  title: string;
  titleMl: string;
  content: string;
  contentMl: string;
  isFlash: boolean;
  isPinned: boolean;
  category: string;
  createdAt: string;
}

export interface LatestUpdate {
  id: string;
  text: string;
  textMl: string;
}

export interface PointSystem {
  individual: { first: number; second: number; third: number };
  group: { first: number; second: number; third: number };
}

export interface EventInfo {
  name: string;
  edition: string;
  organizer: string;
  status: 'Upcoming' | 'Live' | 'Completed';
  totalZones: number;
  totalCategories: number;
  contactEmail: string;
  contactPhone: string;
  instagramUrl: string;
  youtubeUrl: string;
  bannerImage: string | null;
}

export interface DB {
  eventInfo: EventInfo;
  pointSystem: PointSystem;
  zones: Zone[];
  categories: Category[];
  items: Item[];
  results: Result[];
  news: News[];
  latestUpdates: LatestUpdate[];
}

export interface PositionCounts {
  first: number;
  second: number;
  third: number;
}

export interface ZoneLeaderboardEntry {
  zone: Zone;
  totalPoints: number;
  rank: number;
  individual: PositionCounts;
  group: PositionCounts;
  overall: PositionCounts;
}

export interface CategoryMatrixCell {
  points: number | null;
  position: 1 | 2 | 3 | null;
}

export interface CategoryMatrixRow {
  zone: Zone;
  cells: CategoryMatrixCell[];
  total: number;
}

export interface CategoryMatrix {
  category: Category;
  items: Item[];
  rows: CategoryMatrixRow[];
}

