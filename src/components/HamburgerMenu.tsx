'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Trophy, Grid3X3, Radio, Tv, ChevronRight } from 'lucide-react';

const navItems = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/scores', label: 'Scores', icon: Trophy },
  { href: '/details', label: 'Details', icon: Grid3X3 },
  { href: '/news', label: 'News', icon: Radio },
];

interface HamburgerMenuProps {
  onClose: () => void;
}

export default function HamburgerMenu({ onClose }: HamburgerMenuProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-40 menu-overlay"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed top-[57px] right-0 w-72 max-w-full h-screen bg-white z-50 shadow-2xl animate-fadeInDown overflow-y-auto">
        <div className="p-4">
          {/* Navigation section */}
          <p className="text-xs text-gray-400 font-oswald font-semibold tracking-widest uppercase mb-2 px-1">
            Navigation
          </p>

          <div className="flex flex-col gap-1 mb-4">
            {navItems.map(({ href, label, icon: Icon }) => {
              const isActive = pathname === href || (href !== '/' && pathname.startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-oswald font-semibold tracking-wide transition-all ${
                    isActive
                      ? 'bg-crimson text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {isActive && <ChevronRight size={16} className="ml-auto" />}
                </Link>
              );
            })}
          </div>

          {/* Divider */}
          <div className="border-t border-gray-200 my-4" />

          {/* Other Links */}
          <p className="text-xs text-gray-400 font-oswald font-semibold tracking-widest uppercase mb-2 px-1">
            Other Links
          </p>

          <Link
            href="/display"
            onClick={onClose}
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-white font-oswald font-semibold tracking-wide transition-all"
            style={{ background: 'linear-gradient(135deg, #7A1510 0%, #3A0505 100%)' }}
            target="_blank"
          >
            <Tv size={18} />
            <div className="flex-1">
              <div>Big Screen Display</div>
              <div className="text-xs text-gold font-inter font-normal">For Venue</div>
            </div>
            <span className="text-xs bg-gold text-maroon px-2 py-0.5 rounded font-bold">
              For Venue
            </span>
          </Link>
        </div>
      </div>
    </>
  );
}

