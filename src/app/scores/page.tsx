'use client';

import { useState, useEffect, useCallback } from 'react';
import Header from '@/components/Header';
import NavBar from '@/components/NavBar';
import Footer from '@/components/Footer';
import LoadingSpinner from '@/components/LoadingSpinner';
import {
  Trophy, ChevronDown, ChevronUp, Info,
} from 'lucide-react';
import { ZoneLeaderboardEntry } from '@/types';

export default function ScoresPage() {
  const [leaderboard, setLeaderboard] = useState<ZoneLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string>('Upcoming');
  const [accordionOpen, setAccordionOpen] = useState(false);
  const [expandedZone, setExpandedZone] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [lbRes, dataRes] = await Promise.all([
        fetch('/api/leaderboard'),
        fetch('/api/data'),
      ]);
      const lb = await lbRes.json();
      const data = await dataRes.json();
      setLeaderboard(lb);
      setStatus(data.eventInfo?.status ?? 'Upcoming');
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const maxPoints = leaderboard[0]?.totalPoints ?? 1;

  const getRankStyle = (rank: number) => {
    if (rank === 1) return { background: 'linear-gradient(135deg, #C93044 0%, #A02035 100%)' };
    if (rank === 2) return { background: 'linear-gradient(135deg, #F9D84A 0%, #F2C230 100%)' };
    if (rank === 3) return { background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)' };
    return {};
  };

  const getRankTextColor = (rank: number) => {
    if (rank === 1) return 'text-white';
    if (rank === 2) return 'text-maroon';
    if (rank === 3) return 'text-white';
    return 'text-gray-800';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bgpage flex flex-col">
        <Header />
        <NavBar />
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner size={48} />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bgpage flex flex-col">
      <Header onRefresh={fetchData} />
      <NavBar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        {/* Heading */}
        <div className="mb-5">
          <div className="flex items-center gap-3 mb-1">
            {status === 'Live' ? (
              <span className="bg-crimson text-white font-oswald font-bold text-xs px-2.5 py-1 rounded-md tracking-widest uppercase flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-blink" />
                LIVE
              </span>
            ) : status === 'Upcoming' ? (
              <span className="bg-yellow-400 text-yellow-900 font-oswald font-bold text-xs px-2.5 py-1 rounded-md tracking-widest uppercase">
                UPCOMING
              </span>
            ) : (
              <span className="bg-green-600 text-white font-oswald font-bold text-xs px-2.5 py-1 rounded-md tracking-widest uppercase">
                COMPLETED
              </span>
            )}
            <h1 className="font-oswald font-bold text-3xl text-gray-900 tracking-wide">
              Leaderboard
            </h1>
          </div>
          <div className="h-0.5 w-20 bg-gradient-to-r from-gold to-gold-dark rounded" />
        </div>

        {/* Scoring System Accordion */}
        <div className="mb-5 rounded-xl overflow-hidden border border-blue-100">
          <button
            onClick={() => setAccordionOpen(!accordionOpen)}
            className="w-full flex items-center gap-3 p-4 bg-blue-50 hover:bg-blue-100 transition-colors text-left"
          >
            <Info size={18} className="text-blue-500 flex-shrink-0" />
            <span className="font-oswald font-semibold text-blue-800 tracking-wide">
              Scoring System
            </span>
            {accordionOpen ? (
              <ChevronUp size={18} className="ml-auto text-blue-500" />
            ) : (
              <ChevronDown size={18} className="ml-auto text-blue-500" />
            )}
          </button>

          {accordionOpen && (
            <div className="bg-white p-4 border-t border-blue-100">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-oswald font-semibold text-gray-700 mb-2 text-sm uppercase tracking-wide">
                    Individual
                  </h3>
                  <div className="space-y-1">
                    {[['🥇 1st Place', '5 pts'], ['🥈 2nd Place', '3 pts'], ['🥉 3rd Place', '1 pt']].map(([pos, pts]) => (
                      <div key={pos} className="flex justify-between text-sm">
                        <span className="text-gray-600">{pos}</span>
                        <span className="font-mono-num font-bold text-crimson">{pts}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="font-oswald font-semibold text-gray-700 mb-2 text-sm uppercase tracking-wide">
                    Group
                  </h3>
                  <div className="space-y-1">
                    {[['🥇 1st Place', '10 pts'], ['🥈 2nd Place', '6 pts'], ['🥉 3rd Place', '3 pts']].map(([pos, pts]) => (
                      <div key={pos} className="flex justify-between text-sm">
                        <span className="text-gray-600">{pos}</span>
                        <span className="font-mono-num font-bold text-crimson">{pts}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Zone Cards */}
        <div className="space-y-3">
          {leaderboard.length === 0 ? (
            <div className="bg-white rounded-xl p-10 text-center card-shadow">
              <Trophy size={40} className="text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 font-oswald text-lg">No results yet</p>
            </div>
          ) : (
            leaderboard.map((entry) => {
              const isExpanded = expandedZone === entry.zone.id;
              const rank = entry.rank;
              const isTop3 = rank <= 3;
              const progressPct = maxPoints > 0 ? Math.round((entry.totalPoints / maxPoints) * 100) : 0;

              return (
                <div
                  key={entry.zone.id}
                  className={`rounded-xl overflow-hidden card-shadow ${!isTop3 ? 'bg-white border border-gray-100' : ''}`}
                  style={isTop3 ? getRankStyle(rank) : {}}
                >
                  {/* Card header */}
                  <div className="p-4">
                    <div className="flex items-center gap-3">
                      {/* Rank */}
                      <div className={`font-oswald font-black text-3xl w-12 text-center flex-shrink-0 ${
                        isTop3 ? getRankTextColor(rank) : 'text-gray-300'
                      }`}>
                        {rank === 1 ? '🏆' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : (
                          <span>#{rank}</span>
                        )}
                      </div>

                      {/* Zone info */}
                      <div className="flex-1 min-w-0">
                        <div className={`font-oswald font-bold text-lg capitalize leading-tight ${
                          isTop3 ? getRankTextColor(rank) : 'text-gray-800'
                        }`}>
                          {entry.zone.displayName}
                        </div>

                        {/* Tags for top zones */}
                        {rank === 1 && (
                          <span className="inline-block bg-gold text-maroon text-xs font-oswald font-bold px-2 py-0.5 rounded mt-0.5 tracking-wide">
                            LEADING
                          </span>
                        )}

                        {/* Progress bar for rank 4+ */}
                        {!isTop3 && (
                          <div className="mt-2 bg-gray-100 rounded-full h-1.5 w-full overflow-hidden">
                            <div
                              className="bg-crimson h-full rounded-full progress-bar"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Points */}
                      <div className="text-right flex-shrink-0">
                        <div className={`font-mono-num font-black text-2xl ${
                          isTop3 ? getRankTextColor(rank) : 'text-crimson'
                        }`}>
                          {entry.totalPoints}
                        </div>
                        <div className={`text-xs font-oswald ${
                          isTop3 ? (rank === 2 ? 'text-maroon/70' : 'text-white/70') : 'text-gray-400'
                        }`}>
                          POINTS
                        </div>
                      </div>

                      {/* Expand chevron */}
                      <button
                        onClick={() => setExpandedZone(isExpanded ? null : entry.zone.id)}
                        className={`p-1 rounded-lg ${isTop3 ? 'text-white/80 hover:bg-white/10' : 'text-gray-400 hover:bg-gray-100'}`}
                      >
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded content */}
                  {isExpanded && (
                    <div className="bg-white border-t border-gray-100 p-4">
                      {/* Position Awards */}
                      <h3 className="font-oswald font-semibold text-gray-600 text-xs uppercase tracking-widest mb-3">
                        Position Awards
                      </h3>
                      <div className="grid grid-cols-3 gap-2 mb-5">
                        {[
                          { icon: '🏆', label: '1st Place', count: entry.overall.first, bg: 'bg-yellow-50', text: 'text-yellow-800', border: 'border-yellow-200' },
                          { icon: '🥈', label: '2nd Place', count: entry.overall.second, bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
                          { icon: '🥉', label: '3rd Place', count: entry.overall.third, bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
                        ].map(({ icon, label, count, bg, text, border }) => (
                          <div key={label} className={`${bg} ${border} border rounded-lg p-3 text-center`}>
                            <div className="text-2xl mb-1">{icon}</div>
                            <div className={`font-mono-num font-black text-xl ${text}`}>{count}</div>
                            <div className="text-xs text-gray-400 font-oswald">{label}</div>
                          </div>
                        ))}
                      </div>

                      {/* Competition Type Summary */}
                      <h3 className="font-oswald font-semibold text-gray-600 text-xs uppercase tracking-widest mb-3">
                        Competition Type Summary
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { label: 'Group', data: entry.group, color: 'text-blue-600' },
                          { label: 'Individual', data: entry.individual, color: 'text-purple-600' },
                        ].map(({ label, data, color }) => (
                          <div key={label} className="bg-gray-50 rounded-lg p-3">
                            <div className={`font-oswald font-bold text-sm mb-2 ${color}`}>{label}</div>
                            <div className="space-y-1 text-xs">
                              <div className="flex justify-between">
                                <span className="text-gray-500">🥇 1st</span>
                                <span className="font-mono-num font-bold text-gray-700">{data.first}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">🥈 2nd</span>
                                <span className="font-mono-num font-bold text-gray-700">{data.second}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">🥉 3rd</span>
                                <span className="font-mono-num font-bold text-gray-700">{data.third}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

