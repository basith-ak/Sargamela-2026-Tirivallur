import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Big Screen Display | Sargamela 2026-27',
};

export default function DisplayLayout({ children }: { children: React.ReactNode }) {
  return children;
}

