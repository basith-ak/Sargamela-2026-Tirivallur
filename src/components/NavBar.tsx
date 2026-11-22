'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Trophy, Grid3X3, Radio } from 'lucide-react';

const tabs = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/scores', label: 'Scores', icon: Trophy },
  { href: '/details', label: 'Details', icon: Grid3X3 },
  { href: '/news', label: 'News', icon: Radio },
];

export default function NavBar() {
  const pathname = usePathname();

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-[57px] z-40 shadow-sm">
      <div className="flex max-w-6xl mx-auto">
        {tabs.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || (href !== '/' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex-1 flex flex-col items-center justify-center gap-1 py-2.5 px-2 text-xs font-oswald font-semibold tracking-wide transition-all border-b-2 ${
                isActive
                  ? 'bg-crimson text-white border-gold'
                  : 'text-gray-500 border-transparent hover:bg-gray-50 hover:text-gray-700'
              }`}
            >
              <Icon size={16} />
              <span className="uppercase text-[10px] tracking-widest">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

