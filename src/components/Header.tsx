'use client';

import { useState, useEffect } from 'react';
import { RefreshCw, Menu, X } from 'lucide-react';
import { useAutoRefresh } from '@/lib/hooks';
import HamburgerMenu from './HamburgerMenu';
import Logo from './Logo';
import StatusBadge from './StatusBadge';

interface HeaderProps {
  onRefresh?: () => void;
}

export default function Header({ onRefresh }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [status, setStatus] = useState<'Upcoming' | 'Live' | 'Completed'>('Upcoming');

  const { countdown, triggerRefresh } = useAutoRefresh(60000, () => {
    onRefresh?.();
    // Refetch status
    fetch(`/api/data?t=${Date.now()}`, { cache: 'no-store' })
      .then(r => r.json())
      .then(d => setStatus(d.eventInfo?.status ?? 'Upcoming'))
      .catch(() => {});
  });

  useEffect(() => {
    fetch(`/api/data?t=${Date.now()}`, { cache: 'no-store' })
      .then(r => r.json())
      .then(d => setStatus(d.eventInfo?.status ?? 'Upcoming'))
      .catch(() => {});
  }, []);

  return (
    <>
      {/* Top gradient bar */}
      <div className="gradient-top-bar" />

      {/* Sticky header */}
      <header className="sticky top-0 z-50 bg-white shadow-sm border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3 max-w-6xl mx-auto">
          {/* Left: Logo + Title + Status */}
          <div className="flex items-center gap-3">
            <Logo size={40} />
            <div>
              <h1 className="font-oswald text-lg font-bold leading-tight text-gray-900 tracking-wide">
                Sargamela 2026-27
              </h1>
              <StatusBadge status={status} />
            </div>
          </div>

          {/* Right: Countdown + Hamburger */}
          <div className="flex items-center gap-3">
            {/* Refresh countdown chip */}
            <button
              onClick={triggerRefresh}
              className="flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-mono px-2.5 py-1.5 rounded-full transition-colors"
              title="Click to refresh now"
            >
              <RefreshCw size={12} className={countdown <= 5 ? 'text-crimson animate-spin' : 'text-gray-500'} />
              <span className="font-mono-num font-semibold">{countdown}s</span>
            </button>

            {/* Hamburger / X */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-700"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {/* Hamburger menu */}
      {menuOpen && (
        <HamburgerMenu onClose={() => setMenuOpen(false)} />
      )}
    </>
  );
}

