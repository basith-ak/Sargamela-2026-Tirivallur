import { Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer
      className="mt-auto py-8 px-4"
      style={{ background: 'linear-gradient(180deg, #7A1510 0%, #1A0202 100%)' }}
    >
      <div className="max-w-6xl mx-auto">
        {/* Organization name */}
        <div className="text-center mb-4">
          <p className="font-oswald text-xl font-bold text-gold tracking-wide">
            MSM THIRUVALLUR
          </p>
        </div>

        {/* Contact info */}
        <div className="flex flex-wrap justify-center gap-6 mb-6">
          <a
            href="tel:8086331457"
            className="flex items-center gap-2 text-gray-300 hover:text-gold transition-colors text-sm"
          >
            <Phone size={14} />
            <span>8086331457</span>
          </a>
        </div>

        {/* Divider */}
        <div className="border-t border-white/10 mb-4" />

        {/* Copyright */}
        <div className="text-center space-y-1">
          <p className="text-gray-400 text-xs">
            © 2026 MSM THIRUVALLUR. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

