import type { Metadata } from "next";
import "./globals.css";
import VisitorTracker from "@/components/VisitorTracker";

export const metadata: Metadata = {
  title: "Sargamela 2026 | MSM THIRUVALLUR",
  description: "Live scoreboard for Sargamela 2026-27 — Madrasa Arts Festival organised by MSM THIRUVALLUR",
  keywords: "Sargamela, 2026, MSM, THIRUVALLUR, Madrasa, Arts Festival, Scoreboard",
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
  openGraph: {
    title: "Sargamela 2026-27 | MSM THIRUVALLUR",
    description: "Live scoreboard for Sargamela 2026-27 — Madrasa Arts Festival",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ml">
      <head>
        <link rel="icon" href="/logo.png" type="image/png" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>
        <VisitorTracker />
        {children}
      </body>
    </html>
  );
}

