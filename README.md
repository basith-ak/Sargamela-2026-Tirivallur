# Sargamela 2026-27 — Live Scoreboard

**Festival:** Sargamela 2026-27  
**Organizer:** MSM Kozhikode South  
**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open in browser
open http://localhost:3000
```

## 📱 Pages

| URL | Description |
|-----|-------------|
| `http://localhost:3000` | Home page (hero, stats, flash news, leaderboard preview) |
| `http://localhost:3000/scores` | Full live leaderboard with expandable zone cards |
| `http://localhost:3000/details` | Category results matrix table |
| `http://localhost:3000/news` | News & announcements |
| `http://localhost:3000/display` | Big screen display for venue projectors |
| `http://localhost:3000/admin` | Admin login (password: `sargamela2026`) |
| `http://localhost:3000/admin/dashboard` | Admin dashboard (after login) |

## ⚙️ Admin Panel

Default password: `sargamela2026`  
Change it in `.env.local`:
```
ADMIN_PASSWORD=your_secure_password
```

### Admin Features
- **Overview**: Event status toggle (Upcoming → Live → Completed)
- **Results Entry**: Select category → item → zone → position → save
- **News**: Post Malayalam/English bilingual news & flash alerts
- **Settings**: Banner image URL, event status, point system

## 🏆 Scoring System

| Type | 1st | 2nd | 3rd |
|------|-----|-----|-----|
| Individual | 5 pts | 3 pts | 1 pt |
| Group | 10 pts | 6 pts | 3 pts |

## 🗺️ Zones (12)

athanikkal · kadalundi · anangadi · beypore · chaliyam · kunnathpadi · feroke · kallayi · mankavu · chunkam · thiruthiyad · valiyangadi

## 📂 Project Structure

```
src/
├── app/
│   ├── page.tsx           # Home page
│   ├── scores/page.tsx    # Leaderboard
│   ├── details/page.tsx   # Results matrix
│   ├── news/page.tsx      # News
│   ├── display/page.tsx   # Big screen
│   ├── admin/
│   │   ├── page.tsx       # Login
│   │   └── dashboard/page.tsx  # Dashboard
│   └── api/
│       ├── data/route.ts
│       ├── leaderboard/route.ts
│       ├── details/route.ts
│       ├── news/route.ts
│       └── admin/
│           ├── auth/route.ts
│           ├── results/route.ts
│           ├── news/route.ts
│           └── settings/route.ts
├── components/
│   ├── Header.tsx
│   ├── NavBar.tsx
│   ├── HamburgerMenu.tsx
│   ├── Footer.tsx
│   ├── Logo.tsx
│   ├── EducationEmblem.tsx
│   ├── StatusBadge.tsx
│   └── LoadingSpinner.tsx
├── lib/
│   ├── db.json            # Data store (seed data included)
│   ├── data.ts            # Server-side data utilities
│   └── hooks.ts           # Client hooks (auto-refresh)
└── types/
    └── index.ts
```

## 🌐 Data

Data is stored in `src/lib/db.json`. The admin panel writes directly to this file.  
For production, consider migrating to a proper database (PostgreSQL, MongoDB, etc.).

## 🎨 Design Tokens

| Token | Value |
|-------|-------|
| Crimson | `#C93044` |
| Maroon | `#7A1510` |
| Gold | `#F9D84A` |
| Background | `#F5F6FA` |

## 🔄 Auto-Refresh

The site automatically refreshes every **30 seconds**. A countdown chip in the header shows the next refresh time. Refresh pauses when the browser tab is hidden (Page Visibility API).

---

Made with ❤️ for MSM Kozhikode South · Powered by [elabins.com](https://elabins.com)

