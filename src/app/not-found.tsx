import Link from 'next/link';
import { Home } from 'lucide-react';
import Logo from '@/components/Logo';

export default function NotFound() {
  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ background: 'linear-gradient(135deg, #F5F6FA 0%, #FFF 100%)' }}
    >
      <div className="text-center max-w-sm">
        <div className="flex justify-center mb-6">
          <Logo size={80} />
        </div>
        <div className="text-8xl font-oswald font-black text-crimson mb-2">404</div>
        <h1
          className="text-2xl font-bold text-gray-800 mb-2"
          style={{ fontFamily: 'Noto Sans Malayalam, sans-serif' }}
        >
          പേജ് കണ്ടെത്തിയില്ല
        </h1>
        <p className="text-gray-500 mb-6">Page not found</p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-6 py-3 rounded-xl transition-colors"
        >
          <Home size={18} />
          Back to Home
        </Link>
      </div>
    </div>
  );
}

