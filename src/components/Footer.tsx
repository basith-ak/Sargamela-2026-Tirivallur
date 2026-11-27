import Link from 'next/link';
import { Mail, Phone, Instagram, Youtube } from 'lucide-react';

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
            MSM VADAKARA
          </p>
        </div>

        {/* Contact info */}
        <div className="flex flex-wrap justify-center gap-6 mb-5">
          <a
            href="mailto:vadakaramsm@gmail.com"
            className="flex items-center gap-2 text-gray-300 hover:text-gold transition-colors text-sm"
          >
            <Mail size={14} />
            <span>vadakaramsm@gmail.com</span>
          </a>
          <a
            href="tel:+919778202879"
            className="flex items-center gap-2 text-gray-300 hover:text-gold transition-colors text-sm"
          >
            <Phone size={14} />
            <span>+91 97782 02879</span>
          </a>
        </div>

        {/* Social buttons */}
        <div className="flex justify-center gap-3 mb-6">
          <a
            href="https://www.instagram.com/msm_vadakara?gwpx=OGk4MzlpemJsOWhq"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white px-5 py-2 rounded-lg font-oswald font-semibold tracking-wide transition-colors text-sm"
          >
            <Instagram size={16} />
            Instagram
          </a>
          <a
            href="https://youtube.com/@msmvadakara1516?si=XHtlk29UKK_ZtMmw"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 bg-crimson hover:bg-crimson-dark text-white px-5 py-2 rounded-lg font-oswald font-semibold tracking-wide transition-colors text-sm"
          >
            <Youtube size={16} />
            YouTube
          </a>
        </div>

        {/* Divider */}
        <div className="border-t border-white/10 mb-4" />

        {/* Copyright */}
        <div className="text-center space-y-1">
          <p className="text-gray-400 text-xs">
            © 2026 MSM VADAKARA. All rights reserved.
          </p>
          <p className="text-gray-500 text-xs">
            Powered by{' '}
            <a
              href="https://elabins.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold hover:text-gold-light font-semibold transition-colors"
            >
              elabins.com
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

