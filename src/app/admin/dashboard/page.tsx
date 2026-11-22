'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Logo from '@/components/Logo';
import LoadingSpinner from '@/components/LoadingSpinner';
import {
  Trophy, Radio, Settings, LogOut, Plus, Trash2,
  Save, CheckCircle, XCircle
} from 'lucide-react';
import { DB, Zone, Category, Item, Result, News } from '@/types';

type TabType = 'overview' | 'results' | 'news' | 'settings';

export default function AdminDashboard() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [db, setDb] = useState<DB | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Results entry state
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedItem, setSelectedItem] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [selectedPosition, setSelectedPosition] = useState<1 | 2 | 3>(1);

  // News state
  const [newNews, setNewNews] = useState({ title: '', titleMl: '', content: '', contentMl: '', isFlash: false, category: 'general' });

  // Settings state
  const [eventStatus, setEventStatus] = useState<'Upcoming' | 'Live' | 'Completed'>('Upcoming');
  const [bannerImage, setBannerImage] = useState('');

  useEffect(() => {
    const t = sessionStorage.getItem('admin_token');
    if (!t) {
      router.push('/admin');
      return;
    }
    setToken(t);
  }, [router]);

  const fetchDB = useCallback(async () => {
    try {
      const res = await fetch('/api/data');
      const data = await res.json();
      setDb(data.db ?? data);
      setEventStatus(data.eventInfo?.status ?? 'Upcoming');
      setBannerImage(data.eventInfo?.bannerImage ?? '');
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) fetchDB();
  }, [token, fetchDB]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  const headers = { 'Content-Type': 'application/json', 'x-admin-password': token };

  const addResult = async () => {
    if (!selectedItem || !selectedZone) {
      showToast('error', 'Please select item and zone');
      return;
    }
    try {
      const res = await fetch('/api/admin/results', {
        method: 'POST',
        headers,
        body: JSON.stringify({ itemId: selectedItem, zoneId: selectedZone, position: selectedPosition, action: 'add' }),
      });
      if (res.ok) {
        showToast('success', 'Result added!');
        fetchDB();
      } else {
        const e = await res.json();
        showToast('error', e.error ?? 'Failed');
      }
    } catch { showToast('error', 'Network error'); }
  };

  const deleteResult = async (id: string) => {
    try {
      const res = await fetch('/api/admin/results', {
        method: 'POST',
        headers,
        body: JSON.stringify({ id, action: 'delete' }),
      });
      if (res.ok) {
        showToast('success', 'Result deleted');
        fetchDB();
      }
    } catch { showToast('error', 'Network error'); }
  };

  const addNews = async () => {
    if (!newNews.title || !newNews.content) {
      showToast('error', 'Title and content required');
      return;
    }
    try {
      const res = await fetch('/api/admin/news', {
        method: 'POST',
        headers,
        body: JSON.stringify(newNews),
      });
      if (res.ok) {
        showToast('success', 'News posted!');
        setNewNews({ title: '', titleMl: '', content: '', contentMl: '', isFlash: false, category: 'general' });
        fetchDB();
      }
    } catch { showToast('error', 'Network error'); }
  };

  const deleteNews = async (id: string) => {
    try {
      const res = await fetch('/api/admin/news', {
        method: 'DELETE',
        headers,
        body: JSON.stringify({ id }),
      });
      if (res.ok) { showToast('success', 'News deleted'); fetchDB(); }
    } catch { showToast('error', 'Network error'); }
  };

  const saveSettings = async () => {
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers,
        body: JSON.stringify({ status: eventStatus, bannerImage }),
      });
      if (res.ok) { showToast('success', 'Settings saved!'); fetchDB(); }
    } catch { showToast('error', 'Network error'); }
  };

  const logout = () => {
    sessionStorage.removeItem('admin_token');
    router.push('/admin');
  };

  if (loading || !db) {
    return <div className="min-h-screen bg-bgpage flex items-center justify-center"><LoadingSpinner size={48} /></div>;
  }

  const filteredItems = selectedCategory ? db.items.filter(i => i.categoryId === selectedCategory) : [];

  const tabs: { id: TabType; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Overview', icon: Trophy },
    { id: 'results', label: 'Results', icon: CheckCircle },
    { id: 'news', label: 'News', icon: Radio },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-bgpage">
      {/* Top gradient bar */}
      <div className="gradient-top-bar" />

      {/* Header */}
      <header
        className="sticky top-0 z-50 shadow-sm"
        style={{ background: 'linear-gradient(90deg, #7A1510 0%, #3A0505 100%)' }}
      >
        <div className="flex items-center justify-between px-4 py-3 max-w-5xl mx-auto">
          <div className="flex items-center gap-3">
            <Logo size={36} />
            <div>
              <h1 className="font-oswald font-bold text-white text-lg tracking-wide">Admin Panel</h1>
              <p className="text-gold/70 text-xs">Sargamela 2026-27</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <a href="/" target="_blank" className="text-white/60 hover:text-white text-xs">View Site</a>
            <button onClick={logout} className="flex items-center gap-1.5 text-white/70 hover:text-white text-sm">
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="flex max-w-5xl mx-auto">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-5 py-3 font-oswald font-semibold text-sm tracking-wide border-b-2 transition-all ${
                activeTab === id
                  ? 'border-crimson text-crimson'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`fixed top-20 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold ${
          toast.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
          {toast.message}
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 py-6">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div>
            <h2 className="font-oswald font-bold text-xl text-gray-800 mb-4">Dashboard Overview</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Zones', value: db.zones.length, color: 'text-crimson' },
                { label: 'Categories', value: db.categories.length, color: 'text-blue-600' },
                { label: 'Items', value: db.items.length, color: 'text-purple-600' },
                { label: 'Results', value: db.results.length, color: 'text-green-600' },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-white rounded-xl p-4 card-shadow text-center">
                  <div className={`font-mono-num font-black text-2xl ${color}`}>{value}</div>
                  <div className="text-gray-500 text-xs font-oswald uppercase tracking-wide">{label}</div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-xl card-shadow p-4">
              <h3 className="font-oswald font-semibold text-gray-700 mb-3">Event Status</h3>
              <div className="flex gap-3">
                {(['Upcoming', 'Live', 'Completed'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={async () => {
                      setEventStatus(s);
                      await fetch('/api/admin/settings', { method: 'POST', headers, body: JSON.stringify({ status: s }) });
                      showToast('success', `Status set to ${s}`);
                    }}
                    className={`px-4 py-2 rounded-lg font-oswald font-semibold text-sm transition-all ${
                      (db.eventInfo?.status ?? 'Upcoming') === s
                        ? s === 'Live' ? 'bg-crimson text-white' : s === 'Upcoming' ? 'bg-yellow-400 text-yellow-900' : 'bg-green-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Results Tab */}
        {activeTab === 'results' && (
          <div>
            <h2 className="font-oswald font-bold text-xl text-gray-800 mb-4">Enter Results</h2>

            <div className="bg-white rounded-xl card-shadow p-5 mb-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                {/* Category */}
                <div>
                  <label className="block text-xs font-oswald font-semibold text-gray-600 uppercase tracking-widest mb-1.5">Category</label>
                  <select
                    value={selectedCategory}
                    onChange={e => { setSelectedCategory(e.target.value); setSelectedItem(''); }}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-crimson"
                  >
                    <option value="">Select category...</option>
                    {db.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                {/* Item */}
                <div>
                  <label className="block text-xs font-oswald font-semibold text-gray-600 uppercase tracking-widest mb-1.5">Competition Item</label>
                  <select
                    value={selectedItem}
                    onChange={e => setSelectedItem(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-crimson"
                    disabled={!selectedCategory}
                  >
                    <option value="">Select item...</option>
                    {filteredItems.map(i => (
                      <option key={i.id} value={i.id}>{i.name} ({i.type})</option>
                    ))}
                  </select>
                </div>

                {/* Zone */}
                <div>
                  <label className="block text-xs font-oswald font-semibold text-gray-600 uppercase tracking-widest mb-1.5">Zone</label>
                  <select
                    value={selectedZone}
                    onChange={e => setSelectedZone(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-crimson"
                  >
                    <option value="">Select zone...</option>
                    {db.zones.map(z => <option key={z.id} value={z.id}>{z.displayName}</option>)}
                  </select>
                </div>

                {/* Position */}
                <div>
                  <label className="block text-xs font-oswald font-semibold text-gray-600 uppercase tracking-widest mb-1.5">Position</label>
                  <div className="flex gap-2">
                    {([1, 2, 3] as const).map(p => (
                      <button
                        key={p}
                        onClick={() => setSelectedPosition(p)}
                        className={`flex-1 py-2.5 rounded-lg font-oswald font-bold text-sm transition-all ${
                          selectedPosition === p
                            ? p === 1 ? 'bg-gold text-maroon' : p === 2 ? 'bg-gray-400 text-white' : 'bg-orange-400 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {p === 1 ? '🥇 1st' : p === 2 ? '🥈 2nd' : '🥉 3rd'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={addResult}
                className="flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-6 py-2.5 rounded-lg transition-colors"
              >
                <Plus size={18} /> Add Result
              </button>
            </div>

            {/* Results list */}
            <div className="bg-white rounded-xl card-shadow overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
                <h3 className="font-oswald font-semibold text-gray-700">Current Results ({db.results.length})</h3>
              </div>
              <div className="divide-y divide-gray-50 max-h-96 overflow-y-auto">
                {db.results.map(result => {
                  const item = db.items.find(i => i.id === result.itemId);
                  const zone = db.zones.find(z => z.id === result.zoneId);
                  return (
                    <div key={result.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="text-lg">{result.position === 1 ? '🥇' : result.position === 2 ? '🥈' : '🥉'}</span>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm text-gray-800">{item?.name ?? result.itemId}</div>
                        <div className="text-xs text-gray-500">{zone?.displayName ?? result.zoneId} · {item?.type}</div>
                      </div>
                      <button
                        onClick={() => deleteResult(result.id)}
                        className="text-red-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  );
                })}
                {db.results.length === 0 && (
                  <div className="px-4 py-10 text-center text-gray-400 font-oswald">No results yet</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* News Tab */}
        {activeTab === 'news' && (
          <div>
            <h2 className="font-oswald font-bold text-xl text-gray-800 mb-4">Post News</h2>

            <div className="bg-white rounded-xl card-shadow p-5 mb-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-oswald font-semibold text-gray-600 uppercase tracking-widest mb-1.5">Title (English)</label>
                  <input
                    value={newNews.title}
                    onChange={e => setNewNews({...newNews, title: e.target.value})}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-crimson"
                    placeholder="News title..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-oswald font-semibold text-gray-600 uppercase tracking-widest mb-1.5">Title (Malayalam)</label>
                  <input
                    value={newNews.titleMl}
                    onChange={e => setNewNews({...newNews, titleMl: e.target.value})}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-crimson"
                    placeholder="Malayalam title..."
                    style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-oswald font-semibold text-gray-600 uppercase tracking-widest mb-1.5">Content (English)</label>
                  <textarea
                    value={newNews.content}
                    onChange={e => setNewNews({...newNews, content: e.target.value})}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-crimson"
                    rows={3}
                    placeholder="News content..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-oswald font-semibold text-gray-600 uppercase tracking-widest mb-1.5">Content (Malayalam)</label>
                  <textarea
                    value={newNews.contentMl}
                    onChange={e => setNewNews({...newNews, contentMl: e.target.value})}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-crimson"
                    rows={3}
                    placeholder="Malayalam content..."
                    style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-oswald font-semibold text-gray-600 uppercase tracking-widest mb-1.5">Category</label>
                  <select
                    value={newNews.category}
                    onChange={e => setNewNews({...newNews, category: e.target.value})}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-crimson"
                  >
                    {['general', 'announcement', 'update', 'info'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-3 pt-5">
                  <input
                    type="checkbox"
                    id="isFlash"
                    checked={newNews.isFlash}
                    onChange={e => setNewNews({...newNews, isFlash: e.target.checked})}
                    className="w-4 h-4 accent-crimson"
                  />
                  <label htmlFor="isFlash" className="text-sm font-semibold text-gray-700">
                    📢 Mark as Flash News
                  </label>
                </div>
              </div>

              <button
                onClick={addNews}
                className="flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-6 py-2.5 rounded-lg transition-colors"
              >
                <Plus size={18} /> Post News
              </button>
            </div>

            {/* News list */}
            <div className="space-y-3">
              {db.news.map(item => (
                <div key={item.id} className="bg-white rounded-xl card-shadow p-4 flex items-start gap-3">
                  {item.isFlash && <span className="text-crimson text-lg flex-shrink-0">📢</span>}
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-gray-800">{item.title}</div>
                    <div className="text-xs text-gray-500 mt-0.5" style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}>{item.titleMl}</div>
                    <div className="text-xs text-gray-400 mt-1">{new Date(item.createdAt).toLocaleDateString()}</div>
                  </div>
                  <button
                    onClick={() => deleteNews(item.id)}
                    className="text-red-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors flex-shrink-0"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div>
            <h2 className="font-oswald font-bold text-xl text-gray-800 mb-4">Settings</h2>
            <div className="bg-white rounded-xl card-shadow p-5 space-y-5">
              <div>
                <label className="block text-xs font-oswald font-semibold text-gray-600 uppercase tracking-widest mb-2">Event Status</label>
                <div className="flex gap-3">
                  {(['Upcoming', 'Live', 'Completed'] as const).map(s => (
                    <button
                      key={s}
                      onClick={() => setEventStatus(s)}
                      className={`px-4 py-2 rounded-lg font-oswald font-semibold text-sm transition-all ${
                        eventStatus === s
                          ? s === 'Live' ? 'bg-crimson text-white' : s === 'Upcoming' ? 'bg-yellow-400 text-yellow-900' : 'bg-green-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-oswald font-semibold text-gray-600 uppercase tracking-widest mb-2">Banner Image URL</label>
                <input
                  value={bannerImage}
                  onChange={e => setBannerImage(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-crimson"
                  placeholder="https://example.com/banner.jpg"
                />
              </div>

              <button
                onClick={saveSettings}
                className="flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-6 py-2.5 rounded-lg transition-colors"
              >
                <Save size={18} /> Save Settings
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

