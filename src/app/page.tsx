'use client';

import { useState, useEffect, useCallback } from 'react';
import Header from '@/components/Header';
import NavBar from '@/components/NavBar';
import Footer from '@/components/Footer';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Trophy, Grid3X3, Radio, Megaphone, Rss } from 'lucide-react';
import { ZoneLeaderboardEntry, News, LatestUpdate, EventInfo } from '@/types';

interface HomeData {
  eventInfo: EventInfo;
  leaderboard: ZoneLeaderboardEntry[];
  flashNews: News | null;
  latestUpdates: LatestUpdate[];
}

export default function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/data?t=${Date.now()}`, { cache: 'no-store' });
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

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

  const { eventInfo, leaderboard, flashNews, latestUpdates } = data ?? {
    eventInfo: { name: 'Sargamela 2026-27', status: 'Upcoming', totalZones: 0, totalCategories: 5 } as EventInfo,
    leaderboard: [],
    flashNews: null,
    latestUpdates: [],
  };

  const top3 = leaderboard.slice(0, 3);

  return (
    <div className="min-h-screen bg-bgpage flex flex-col">
      <Header onRefresh={fetchData} />
      <NavBar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-0 pb-8">
        {/* Hero Banner Section */}
        <section className="relative overflow-hidden w-full bg-[#FAF5E6] border-b border-amber-200/60 shadow-xs">
          <div className="w-full max-w-5xl mx-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={eventInfo.bannerImage || '/hero-banner.jpg'}
              alt={eventInfo.name || 'മദ്‌റസ സർഗ്ഗമേള 2026-27'}
              className="w-full h-auto object-contain max-h-[480px] mx-auto block"
            />
          </div>
        </section>

        {/* Stats Row */}
        <section className="px-4 -mt-5 relative z-10">
          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: Trophy, value: eventInfo.totalZones, label: 'Madrasa', valueColor: 'text-crimson' },
              { icon: Grid3X3, value: eventInfo.totalCategories, label: 'Categories', valueColor: 'text-crimson' },
              { icon: Radio, value: eventInfo.status, label: 'Status', valueColor: 'text-gold-dark' },
            ].map(({ icon: Icon, value, label, valueColor }) => (
              <div
                key={label}
                className="bg-white rounded-xl p-4 card-shadow flex flex-col items-center text-center"
              >
                <Icon size={20} className="text-crimson mb-2" />
                <div className={`font-oswald font-bold text-xl ${valueColor}`}>{value}</div>
                <div className="text-gray-500 text-xs mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Flash News Banner */}
        {flashNews && (
          <section className="px-4 mt-4">
            <div
              className="rounded-xl p-4 overflow-hidden relative"
              style={{ background: 'linear-gradient(135deg, #C93044 0%, #A02035 100%)' }}
            >
              <div className="flex items-start gap-3">
                <div className="bg-white/20 rounded-lg p-2 flex-shrink-0">
                  <Megaphone size={18} className="text-white" />
                </div>
                <div className="flex-1 overflow-hidden">
                  <span className="font-oswald font-bold text-gold text-xs tracking-widest uppercase">
                    Flash News
                  </span>
                  <div className="overflow-hidden mt-1">
                    <p
                      className="text-white text-sm leading-relaxed"
                      style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}
                    >
                      {flashNews.contentMl}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Latest Updates */}
        {latestUpdates.length > 0 && (
          <section className="px-4 mt-4">
            <div className="rounded-xl overflow-hidden card-shadow">
              <div
                className="flex items-center gap-2 px-4 py-3"
                style={{ background: 'linear-gradient(135deg, #C93044 0%, #A02035 100%)' }}
              >
                <Rss size={16} className="text-gold" />
                <span className="font-oswald font-bold text-white tracking-wide uppercase text-sm">
                  Latest Updates
                </span>
              </div>
              <div className="bg-amber-50 p-4 space-y-3">
                {latestUpdates.map((update) => (
                  <div key={update.id} className="flex items-start gap-2">
                    <span className="text-crimson font-bold mt-0.5">●</span>
                    <p
                      className="text-gray-800 text-sm leading-relaxed font-semibold"
                      style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}
                    >
                      {update.textMl}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Top 3 Leaders */}
        <section className="px-4 mt-6">
          <div className="flex items-center gap-2 mb-3">
            <Trophy size={20} className="text-gold-dark" />
            <h2 className="font-oswald text-xl font-bold text-gray-800 tracking-wide uppercase">
              Top Leaders
            </h2>
          </div>

          <div className="space-y-2">
            {top3.length === 0 ? (
              <div className="bg-white rounded-xl p-6 text-center card-shadow">
                <p className="text-gray-400 font-oswald">No results yet</p>
              </div>
            ) : (
              top3.map((entry) => (
                <div
                  key={entry.zone.id}
                  className={`rounded-xl p-4 flex items-center gap-4 card-shadow ${
                    entry.rank === 1 ? 'border-2 border-gold' : 'bg-white border border-gray-100'
                  }`}
                  style={
                    entry.rank === 1
                      ? { background: 'linear-gradient(135deg, #FDE87A 0%, #F9D84A 100%)' }
                      : {}
                  }
                >
                  {/* Rank badge */}
                  <div
                    className={`font-oswald font-black text-2xl w-10 text-center ${
                      entry.rank === 1 ? 'text-maroon' : 'text-crimson'
                    }`}
                  >
                    #{entry.rank}
                  </div>

                  {/* Zone name */}
                  <div className="flex-1">
                    <div
                      className={`font-oswald font-bold text-lg capitalize ${
                        entry.rank === 1 ? 'text-maroon' : 'text-gray-800'
                      }`}
                    >
                      {entry.zone.displayName || entry.zone.name}
                    </div>
                    <div
                      className={`text-xs ${entry.rank === 1 ? 'text-maroon/70' : 'text-gray-400'}`}
                      style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}
                    >
                      {entry.zone.malayalamName}
                    </div>
                  </div>

                  {/* Points */}
                  <div className="text-right">
                    <div
                      className={`font-mono-num font-black text-2xl ${
                        entry.rank === 1 ? 'text-maroon' : 'text-crimson'
                      }`}
                    >
                      {entry.totalPoints}
                    </div>
                    <div
                      className={`text-xs font-oswald ${
                        entry.rank === 1 ? 'text-maroon/70' : 'text-gray-400'
                      }`}
                    >
                      POINTS
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Banner/Poster block */}
        <section className="px-4 mt-6">
          <div
            className="rounded-xl overflow-hidden p-10 text-center relative"
            style={{
              background: 'linear-gradient(135deg, #2D1B69 0%, #1A0A3A 50%, #0D1B40 100%)',
              border: '2px solid #F9D84A',
            }}
          >
            <div
              className="absolute inset-0 opacity-10"
              style={{ backgroundImage: 'radial-gradient(ellipse at center, #F9D84A 0%, transparent 70%)' }}
            />
            <div className="relative z-10">
              {eventInfo.bannerImage && eventInfo.bannerImage !== '/hero-banner.jpg' && eventInfo.bannerImage !== '/banner.jpg' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={eventInfo.bannerImage}
                  alt="Sargamela Banner"
                  className="max-w-full rounded-lg mx-auto"
                />
              ) : (
                <div>
                  <p
                    className="font-oswald font-black text-2xl sm:text-3xl tracking-widest uppercase"
                    style={{ color: '#E8DEFF', letterSpacing: '0.15em', textShadow: '0 2px 20px rgba(248,228,255,0.3)' }}
                  >
                    Generational
                  </p>
                  <p
                    className="font-oswald font-black text-2xl sm:text-3xl tracking-widest uppercase"
                    style={{ color: '#E8DEFF', letterSpacing: '0.15em', textShadow: '0 2px 20px rgba(248,228,255,0.3)' }}
                  >
                    Student Confluence
                  </p>
                  <div className="flex justify-center mt-4">
                    <div className="h-0.5 w-24 bg-gradient-to-r from-gold to-transparent rounded" />
                  </div>
                  <p className="text-gold/60 text-xs mt-3 font-oswald tracking-widest uppercase">
                    Sargamela 2026-27 · MSM Kozhikode South
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

