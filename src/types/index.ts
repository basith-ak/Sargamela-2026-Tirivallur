export interface Zone {
  id: string;
  name: string;
  displayName: string;
  malayalamName?: string;
  order: number;
  active: boolean;
  color?: string;
  logo?: string;
}

export interface Category {
  id: string;
  name: string;
  malayalamName?: string;
  ageGroup?: string;
  order: number;
  showTotal: boolean;
  description?: string;
}

export interface Item {
  id: string;
  categoryId: string;
  name: string;
  malayalamName?: string;
  type: 'individual' | 'group';
  stage?: string;
  scheduledAt?: string;
  order: number;
  status: 'Pending' | 'Ongoing' | 'Completed';
  gradeEligible: boolean;
}

export interface Result {
  id: string;
  itemId: string;
  zoneId: string;
  position?: number | null; // 1, 2, 3, etc. or null
  grade?: string | null;    // "A", "B", etc. or null
}

export interface ScoringPosition {
  position: number;
  label: string;
  groupPoints: number;
  individualPoints: number;
}

export interface ScoringGrade {
  grade: string;
  color: string;
  groupPoints: number;
  individualPoints: number;
}

export interface ScoringConfig {
  positions: ScoringPosition[];
  grades: ScoringGrade[];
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

export interface AuditLog {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  user?: string;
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
  scoringConfig: ScoringConfig;
  zones: Zone[];
  categories: Category[];
  items: Item[];
  results: Result[];
  news: News[];
  latestUpdates: LatestUpdate[];
  auditLogs?: AuditLog[];
}

export interface PositionCounts {
  first: number;
  second: number;
  third: number;
  [key: string]: number;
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
  position: number | null;
  grade?: string | null;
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
