'use client';

import { useState, useEffect, useCallback } from 'react';
import { ZoneLeaderboardEntry, News, LatestUpdate, EventInfo } from '@/types';

interface DisplayData {
  eventInfo: EventInfo;
  leaderboard: ZoneLeaderboardEntry[];
  flashNews: News | null;
  latestUpdates: LatestUpdate[];
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export default function DisplayPage() {
  const [data, setData] = useState<DisplayData | null>(null);
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/data?t=${Date.now()}`, { cache: 'no-store' });
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    fetchData();

    // Auto-refresh every 60s
    const interval = setInterval(fetchData, 60000);

    // Clock tick
    const clock = setInterval(() => {
      const now = new Date();
      setCurrentTime(formatTime(now));
      setCurrentDate(now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    }, 1000);

    return () => {
      clearInterval(interval);
      clearInterval(clock);
    };
  }, [fetchData]);

  // Initialize time
  useEffect(() => {
    const now = new Date();
    setCurrentTime(formatTime(now));
    setCurrentDate(now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  }, []);

  const leaderboard = data?.leaderboard ?? [];
  const flashNews = data?.flashNews;
  const latestUpdates = data?.latestUpdates ?? [];
  const status = data?.eventInfo?.status ?? 'Upcoming';
  const maxPoints = leaderboard[0]?.totalPoints ?? 1;

  return (
    <div
      className="min-h-screen flex flex-col overflow-hidden"
      style={{ background: '#0A0A0A', fontFamily: 'Oswald, sans-serif' }}
    >
      {/* Top bar */}
      <div className="gradient-top-bar" />

      {/* Header */}
      <div
        className="flex items-center justify-between px-8 py-4"
        style={{ background: 'linear-gradient(90deg, #1A0202 0%, #3A0505 100%)' }}
      >
        <div className="flex items-center gap-4">
          {/* Logo placeholder */}
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-gold font-black text-xl"
            style={{ background: 'linear-gradient(135deg, #F9D84A, #F2C230)', color: '#3A0505' }}
          >
            ✦
          </div>
          <div>
            <div className="text-white font-black text-2xl tracking-widest uppercase" style={{ fontFamily: 'Oswald, sans-serif' }}>
              Sargamela 2026-27
            </div>
            <div className="text-gold text-xs tracking-widest" style={{ fontFamily: 'Oswald, sans-serif' }}>
              MSM Kozhikode South · Live Leaderboard
            </div>
          </div>
        </div>

        <div className="text-right">
          {/* Status */}
          {status === 'Live' && (
            <div className="flex items-center gap-2 justify-end mb-1">
              <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-blink" />
              <span className="text-red-400 font-black text-sm tracking-widest">LIVE</span>
            </div>
          )}
          <div className="text-white font-mono-num text-2xl font-bold">{currentTime}</div>
          <div className="text-gray-400 text-xs">{currentDate}</div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 p-6 grid grid-cols-3 gap-6 overflow-hidden">
        {/* Leaderboard */}
        <div className="col-span-2">
          <h2
            className="text-gold font-black text-xl tracking-widest uppercase mb-4"
            style={{ fontFamily: 'Oswald, sans-serif' }}
          >
            🏆 Madrasa Rankings
          </h2>

          <div className="space-y-3">
            {leaderboard.length === 0 ? (
              <div className="rounded-xl p-10 text-center text-gray-500 bg-[#141414] border border-gray-800">
                <p className="font-oswald text-xl text-gray-400 font-bold uppercase tracking-wider">No Madrasas Registered Yet</p>
                <p className="text-xs text-gray-600 mt-2 tracking-wide font-sans">Madrasa scores and rankings will appear here once announced</p>
              </div>
            ) : (
              leaderboard.slice(0, 8).map((entry) => {
              const pct = maxPoints > 0 ? (entry.totalPoints / maxPoints) * 100 : 0;
              const rankColors: Record<number, string> = {
                1: 'linear-gradient(90deg, #C93044 0%, #A02035 100%)',
                2: 'linear-gradient(90deg, #7A6500 0%, #5A4A00 100%)',
                3: 'linear-gradient(90deg, #145A32 0%, #0D3B22 100%)',
              };
              const bgStyle = rankColors[entry.rank] ?? 'linear-gradient(90deg, #1A1A1A 0%, #111111 100%)';

              return (
                <div
                  key={entry.zone.id}
                  className="rounded-xl overflow-hidden flex items-center"
                  style={{ background: bgStyle }}
                >
                  {/* Rank */}
                  <div
                    className="w-16 text-center py-4 font-black text-3xl"
                    style={{ color: entry.rank <= 3 ? '#F9D84A' : '#888' }}
                  >
                    {entry.rank === 1 ? '🏆' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `#${entry.rank}`}
                  </div>

                  {/* Zone name + bar */}
                  <div className="flex-1 px-4 py-3">
                    <div className="text-white font-black text-xl uppercase tracking-wide">
                      {entry.zone.displayName || entry.zone.name}
                    </div>
                    <div className="mt-2 bg-black/30 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background: entry.rank === 1 ? '#F9D84A' : entry.rank === 2 ? '#C0A020' : '#4CAF50',
                        }}
                      />
                    </div>
                  </div>

                  {/* Points */}
                  <div className="px-6 text-right">
                    <div
                      className="font-black text-4xl"
                      style={{ fontFamily: 'Roboto Mono, monospace', color: '#F9D84A' }}
                    >
                      {entry.totalPoints}
                    </div>
                    <div className="text-gray-400 text-xs tracking-widest uppercase">Points</div>
                  </div>
                </div>
              );
            }))}
          </div>
        </div>

        {/* Right panel */}
        <div className="flex flex-col gap-4">
          {/* Latest updates */}
          <div
            className="rounded-xl overflow-hidden flex-1"
            style={{ background: '#141414' }}
          >
            <div
              className="px-4 py-3"
              style={{ background: 'linear-gradient(90deg, #C93044, #A02035)' }}
            >
              <span className="text-white font-black text-sm tracking-widest uppercase">
                📢 Latest Updates
              </span>
            </div>
            <div className="p-4 space-y-3 overflow-y-auto">
              {latestUpdates.map((u) => (
                <div key={u.id} className="text-gray-300 text-sm border-l-2 border-gold pl-3">
                  <p style={{ fontFamily: 'Noto Sans Malayalam, sans-serif', fontSize: '14px' }}>
                    {u.textMl}
                  </p>
                </div>
              ))}
              {latestUpdates.length === 0 && (
                <p className="text-gray-600 text-sm">No updates yet</p>
              )}
            </div>
          </div>

          {/* Top 3 highlight */}
          {leaderboard.length > 0 && (
            <div
              className="rounded-xl overflow-hidden"
              style={{ background: '#141414' }}
            >
              <div
                className="px-4 py-3"
                style={{ background: 'linear-gradient(90deg, #7A6500, #5A4A00)' }}
              >
                <span className="text-gold font-black text-sm tracking-widest uppercase">
                  🥇 Top 3 Madrasas
                </span>
              </div>
              <div className="p-3 space-y-2">
                {leaderboard.slice(0, 3).map((entry) => (
                  <div key={entry.zone.id} className="flex items-center gap-3">
                    <span className="text-xl">
                      {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : '🥉'}
                    </span>
                    <span className="text-white font-bold flex-1 uppercase text-sm">
                      {entry.zone.displayName || entry.zone.name}
                    </span>
                    <span className="font-mono-num font-black text-gold text-lg">
                      {entry.totalPoints}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Flash News Ticker */}
      {flashNews && (
        <div
          className="flex items-center gap-4 py-3 overflow-hidden"
          style={{ background: 'linear-gradient(90deg, #C93044, #A02035)' }}
        >
          <div className="flex-shrink-0 px-4 flex items-center gap-2 border-r border-white/20">
            <span className="text-gold font-black text-sm tracking-widest whitespace-nowrap">
              📢 FLASH NEWS
            </span>
          </div>
          <div className="flex-1 overflow-hidden">
            <span
              className="ticker-animate text-white font-semibold text-sm"
              style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}
            >
              {flashNews.contentMl} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {flashNews.content}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

