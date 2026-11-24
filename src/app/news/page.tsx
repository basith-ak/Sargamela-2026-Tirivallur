'use client';

import { useState, useEffect, useCallback } from 'react';
import Header from '@/components/Header';
import NavBar from '@/components/NavBar';
import Footer from '@/components/Footer';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Radio, Megaphone, Clock } from 'lucide-react';
import { News } from '@/types';

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffDay > 0) return `${diffDay} day${diffDay > 1 ? 's' : ''} ago`;
  if (diffHr > 0) return `${diffHr} hour${diffHr > 1 ? 's' : ''} ago`;
  if (diffMin > 0) return `${diffMin} minute${diffMin > 1 ? 's' : ''} ago`;
  return 'Just now';
}

const categoryColors: Record<string, string> = {
  announcement: 'bg-crimson text-white',
  update: 'bg-blue-100 text-blue-800',
  info: 'bg-green-100 text-green-800',
  general: 'bg-gray-100 text-gray-700',
};

export default function NewsPage() {
  const [news, setNews] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNews = useCallback(async () => {
    try {
      const res = await fetch(`/api/news?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      setNews(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchNews(); }, [fetchNews]);

  const flashNews = news.filter(n => n.isFlash);
  const regularNews = news.filter(n => !n.isFlash);

  return (
    <div className="min-h-screen bg-bgpage flex flex-col">
      <Header onRefresh={fetchNews} />
      <NavBar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        {/* Heading */}
        <div className="flex items-center gap-3 mb-5">
          <Radio size={22} className="text-crimson" />
          <div>
            <h1 className="font-oswald font-bold text-2xl text-gray-900 tracking-wide">
              News & Announcements
            </h1>
            <div className="h-0.5 w-20 bg-gradient-to-r from-gold to-gold-dark rounded mt-1" />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <LoadingSpinner size={48} />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Flash News pinned at top */}
            {flashNews.map((item) => (
              <div
                key={item.id}
                className="rounded-xl overflow-hidden card-shadow"
                style={{ background: 'linear-gradient(135deg, #C93044 0%, #A02035 100%)' }}
              >
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="bg-white/20 rounded-lg p-1.5">
                      <Megaphone size={16} className="text-white" />
                    </div>
                    <span className="font-oswald font-bold text-gold text-xs tracking-widest uppercase">
                      Flash News
                    </span>
                    <span className="ml-auto text-white/60 text-xs flex items-center gap-1">
                      <Clock size={12} />
                      {timeAgo(item.createdAt)}
                    </span>
                  </div>

                  <h2
                    className="text-white font-bold text-lg leading-tight mb-1"
                    style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}
                  >
                    {item.titleMl}
                  </h2>
                  <p className="text-white/80 text-sm font-semibold mb-2">{item.title}</p>

                  <p
                    className="text-white/90 text-sm leading-relaxed"
                    style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}
                  >
                    {item.contentMl}
                  </p>
                  <p className="text-white/70 text-xs mt-1 leading-relaxed">{item.content}</p>
                </div>
              </div>
            ))}

            {/* Regular news */}
            {regularNews.map((item) => (
              <div key={item.id} className="bg-white rounded-xl card-shadow overflow-hidden">
                <div className="p-4">
                  {/* Category badge + time */}
                  <div className="flex items-center gap-2 mb-3">
                    <span
                      className={`text-xs font-oswald font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wide ${
                        categoryColors[item.category] ?? 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {item.category}
                    </span>
                    <span className="ml-auto text-gray-400 text-xs flex items-center gap-1">
                      <Clock size={12} />
                      {timeAgo(item.createdAt)}
                    </span>
                  </div>

                  {/* Title */}
                  <h2
                    className="font-bold text-lg text-gray-900 leading-tight mb-0.5"
                    style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}
                  >
                    {item.titleMl}
                  </h2>
                  <p className="text-gray-500 text-sm mb-3">{item.title}</p>

                  {/* Content */}
                  <p
                    className="text-gray-700 text-sm leading-relaxed mb-2"
                    style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}
                  >
                    {item.contentMl}
                  </p>
                  <p className="text-gray-500 text-xs leading-relaxed">{item.content}</p>
                </div>

                {/* Bottom divider */}
                <div className="h-0.5 bg-gradient-to-r from-crimson/20 via-gold/20 to-transparent" />
              </div>
            ))}

            {news.length === 0 && (
              <div className="bg-white rounded-xl p-10 text-center card-shadow">
                <Radio size={40} className="text-gray-200 mx-auto mb-3" />
                <p className="text-gray-400 font-oswald text-lg">No news yet</p>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

