import { ScoringConfig } from '@/types';

export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
  positions: [
    { position: 1, label: '1st Place', groupPoints: 10, individualPoints: 5 },
    { position: 2, label: '2nd Place', groupPoints: 8, individualPoints: 3 },
    { position: 3, label: '3rd Place', groupPoints: 6, individualPoints: 1 },
  ],
  grades: [
    { grade: 'A', color: '#16a34a', groupPoints: 2, individualPoints: 1 },
    { grade: 'B', color: '#2563eb', groupPoints: 1, individualPoints: 1 },
  ],
};

export const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
  'Pragma': 'no-cache',
  'Expires': '0',
};
