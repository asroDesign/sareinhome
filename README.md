# 🏠 املاک‌یاب — Amlak-Yab Real-Estate Enterprise Platform

An enterprise-grade Persian real-estate marketplace built with **Next.js 16 (App Router)**, **TypeScript**, **Drizzle ORM**, **PostgreSQL**, and **Tailwind CSS 4**.

Full-featured, SEO-first, RTL-ready. Includes agency panel, host panel, admin CMS, blog, home-page builder, Zarinpal payment, SMS.ir/Kavenegar integration, live chat, smart inquiry system, per-date booking pricing, dynamic feature system, presentation "case files" for agencies, and much more.

---

## 📋 Table of Contents

1. [Features](#-features)
2. [Requirements](#-requirements)
3. [Quick Start (Local)](#-quick-start-local)
4. [Environment Variables](#-environment-variables)
5. [Database Setup](#-database-setup)
6. [Project Structure](#-project-structure)
7. [Roles & Panels](#-roles--panels)
8. [Common Tasks](#-common-tasks)
9. [Deployment](#-deployment)
10. [Troubleshooting](#-troubleshooting)

---

## ✨ Features

### Public
- 🏠 **Property listings** with 30+ categories (sale, rent, mortgage, daily, pre-sale)
- 🗺️ **Interactive map** (Leaflet + OpenStreetMap) with filters, clustering, pin details in a modal
- 📅 **Persian (Jalali) calendar** everywhere with a beautiful custom date-picker & range-picker
- 🎯 **Smart inquiry system** — user posts requirements, SMS notifications to matching hosts, host responds with pricing offer
- 🏖️ **Daily rental booking** with per-date pricing, guest/car capacity, verified guest reviews
- 💬 **Live chat** with the property owner
- 🔍 **SEO-first architecture** — JSON-LD schemas (Product, Residence, LocalBusiness, BlogPosting, FAQPage, Breadcrumb), dynamic sitemap.xml, RSS feed, robots.txt
- 📊 **Price chart** — 12-month history per neighborhood (SVG line chart)
- 🎨 **Blog** with categories, tags, related posts, RSS feed
- 🔧 **Tools** — price estimator (per-neighborhood coefficients), commission calculator, mortgage↔rent converter
- 📷 **Property gallery** — carousel with swipe/keyboard nav, fullscreen lightbox with pan+zoom
- ⭐ **Favorites**, 🖨️ **Print**, 📤 **Share** (Telegram, WhatsApp, Instagram helper, X, LinkedIn)

### User Panel (`/dashboard`)
- Pisخوان with stats + wallet balance
- My listings, favorites, chats, bookings, inquiries
- Wallet (deposit / withdraw / transaction history)
- Account settings (profile, avatar)

### Host Panel (`/host`)
- Requires admin approval via `/host/request` form
- Manage daily-rental listings
- **Calendar-based per-date pricing** (block dates, holiday pricing)
- Receive booking-inquiries from users; respond with custom offer price
- Wallet with automatic commission split

### Agency Panel (`/agency`)
- Requires an active subscription (admin-controlled)
- Manage agency listings, profile, subscription
- 🎁 **Case Files (فایل مشتری)** — modular presentation system
  - Group multiple properties into a themed "portfolio" for a specific client
  - Get a public share link (`/f/[token]`)
  - Clients can react to each property (like / interested / dislike) and add notes
  - Full analytics on views & reactions

### Admin Panel (`/admin`)
- Comprehensive dashboard with key metrics
- CRUD for: properties (moderate/feature/verify), categories, features, locations (provinces/cities/neighborhoods), agencies, users, packages, discount codes, orders, bookings, wallet, chats, tickets, reports, inquiries, SMS logs, banned words, FAQs, blog posts + categories, home-page blocks, and site settings
- Agency subscription control (activate/deactivate/expiry)
- Host-request approvals
- Banned-word filter for chat & listings

---

## 🔧 Requirements

- **Node.js** ≥ 20
- **PostgreSQL** ≥ 14 (running locally on port `5432`)
- **npm** ≥ 10

---

## 🚀 Quick Start (Local)

```bash
# 1) Clone & install
git clone <your-repo> amlak-yab
cd amlak-yab
npm install

# 2) Start PostgreSQL (macOS with Homebrew)
brew services start postgresql
# On Linux: sudo systemctl start postgresql
# On Windows: start the "postgresql-x64-*" service

# 3) Create the database
createdb app_db
# Or with psql: psql -U postgres -c "CREATE DATABASE app_db;"

# 4) Copy the example .env
cp .env .env.local          # only if you want to override
# (the default .env already points to postgresql://postgres:postgres@127.0.0.1:5432/app_db)

# 5) Push the schema to your database
npx drizzle-kit push

# 6) Start dev server
npm run dev
```

Open **http://localhost:3000**.

The first request seeds all sample data (categories, cities, packages, ~120 demo properties, blog posts, admin user, etc.) — this only runs once.

### 🔑 Default Accounts

After the first seed, these accounts exist:

| Role   | Phone         | How to login                                 |
|--------|---------------|----------------------------------------------|
| Admin  | `09120000000` | Enter phone → OTP code shown in the UI (dev mode) |
| User   | any 09xxxxxxxxx | Auto-registered on first OTP request       |

> **OTP in dev mode:** Since `SMS_IR_API_KEY` and `KAVENEGAR_API_KEY` env vars aren't set, the OTP code is returned in the JSON response of `/api/auth/request-otp` and shown as a hint in the login form. In production, wire up either provider.

---

## 🔐 Environment Variables

Create a `.env` (or `.env.local`) at the project root:

```env
# Required
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db

# Optional — set in production
SESSION_SECURE=true                    # Set to "true" behind HTTPS
APP_URL=https://amlak.example.com

# Payment (Zarinpal) — leave empty for sandbox mode
ZARINPAL_MERCHANT_ID=

# SMS providers — leave empty for sandbox mode (OTP shown in UI)
SMS_PROVIDER=sms.ir                    # sms.ir | kavenegar
SMS_IR_API_KEY=
KAVENEGAR_API_KEY=
```

---

## 🗄️ Database Setup

### First-time push
```bash
npx drizzle-kit push
```

### Reset all data (dangerous!)
```bash
psql postgresql://postgres:postgres@127.0.0.1:5432/app_db -c \
  "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
npx drizzle-kit push
# Then reload the home page — it will re-seed automatically
```

### Inspect tables
```bash
psql postgresql://postgres:postgres@127.0.0.1:5432/app_db -c "\dt"
```

### Add/modify a schema
1. Edit `src/db/schema.ts`
2. Run `npx drizzle-kit push` (no migration files needed — direct diff & apply)

---

## 📁 Project Structure

```
src/
├── app/                         # Next.js App Router
│   ├── (public pages)
│   │   ├── page.tsx             # Home
│   │   ├── properties/          # Listings + detail + filters
│   │   ├── map/                 # Interactive map
│   │   ├── agencies/            # Agency directory + detail
│   │   ├── daily/               # Daily-rental map
│   │   ├── inquiry/             # Smart inquiry form
│   │   ├── blog/                # Blog + [slug] + RSS
│   │   ├── packages/            # Package purchase
│   │   ├── submit/              # Multi-step listing form
│   │   ├── login/               # Phone + OTP auth
│   │   ├── support/             # Ticket system
│   │   ├── tools/               # Price estimator, commission, mortgage
│   │   ├── f/[token]/           # Public case-file share view
│   │   └── payment/success/
│   │
│   ├── dashboard/               # User panel (auto-login guard)
│   │   ├── page.tsx
│   │   ├── listings/, favorites/, chats/, bookings/, inquiries/, wallet/, settings/
│   │   └── layout.tsx           # Uses PanelShell + role guard
│   │
│   ├── host/                    # Host panel (role: host | admin)
│   │   ├── page.tsx
│   │   ├── listings/, bookings/, inquiries/[id]/, calendar/, wallet/, request/
│   │   └── layout.tsx
│   │
│   ├── agency/                  # Agency panel (role: agency | admin)
│   │   ├── page.tsx
│   │   ├── listings/, case-files/[id], chats/, profile/, subscription/
│   │   └── layout.tsx
│   │
│   ├── admin/                   # Admin panel (role: admin)
│   │   ├── page.tsx             # Dashboard
│   │   ├── properties/, categories/, features/, locations/, agencies/, users/
│   │   ├── packages/, discounts/, orders/, bookings/, wallet/
│   │   ├── chat/, tickets/, reports/, inquiries/, sms/
│   │   ├── banned-words/, faqs/, settings/, seo/
│   │   ├── blog/, home-builder/, host-requests/
│   │   └── layout.tsx           # AdminShell
│   │
│   └── api/                     # REST endpoints
│       ├── auth/                # request-otp, verify-otp, logout, me
│       ├── admin/               # Admin CRUD endpoints
│       ├── properties/          # POST create listing + GET similar prices
│       ├── favorites/, reviews/, reports/, tickets/, chat/
│       ├── bookings/, inquiries/, wallet/, profile/
│       ├── case-files/          # Agency case-file system
│       ├── host/, host-requests/, host/calendar/, host/inquiry-responses/
│       ├── payment/zarinpal/    # + /quote for live invoice
│       ├── categories/[id]/features/  # Dynamic feature list per category
│       └── health/
│
├── components/
│   ├── SiteChrome.tsx           # Header + Footer (hides on panel routes)
│   ├── PanelShell.tsx           # Shared sidebar for user/host/agency/admin
│   ├── PropertyCard.tsx
│   ├── PropertyGallery.tsx      # Carousel + lightbox with zoom
│   ├── PropertyActions.tsx      # Favorite / Print / AddToCaseFile
│   ├── PropertyExtras.tsx       # Booking widget, price chart, reviews, share
│   ├── PropertyReviews.tsx      # Verified-guest reviews for daily rentals
│   ├── ChatDrawer.tsx           # Live chat with owner
│   ├── JalaliDatePicker.tsx     # Persian calendar picker + range
│   ├── Icon.tsx                 # iconsax-react wrapper
│   ├── Loading.tsx              # PageLoader / CardSkeleton / Spinner
│   ├── RouteProgress.tsx        # Top progress bar on route changes
│   └── SetupNeeded.tsx          # Fallback UI if DB schema missing
│
├── db/
│   ├── schema.ts                # All Drizzle table definitions (~35 tables)
│   └── index.ts                 # Pool + drizzle() client
│
└── lib/
    ├── auth.ts                  # OTP + session (cookie-based)
    ├── seed.ts                  # Initial data seed (idempotent)
    ├── extraSeed.ts             # Banned words, features, blog, settings, price history
    ├── queries.ts               # Common DB queries (listProperties, getRelated, ...)
    ├── iranLocations.ts         # 31 provinces + capital cities data
    ├── settings.ts              # Cached site-settings loader
    ├── sms.ts                   # SMS.ir/Kavenegar provider abstraction
    ├── jalali.ts                # Jalali↔Gregorian conversion utilities
    ├── format.ts                # Persian digits, price formatter, timeAgo
    └── constants.ts             # Deal labels, feature groups, SITE_URL
```

---

## 👥 Roles & Panels

| Role       | Login Panel       | Route      | Notes                                              |
|------------|-------------------|------------|----------------------------------------------------|
| `user`     | User Dashboard    | `/dashboard` | Default role for any registered phone            |
| `host`     | Host Panel        | `/host`     | Granted after admin approves `/host/request`      |
| `agency`   | Agency Panel      | `/agency`   | Requires an active subscription (admin-managed)   |
| `admin`    | Admin Panel       | `/admin`    | Full CRUD access to everything                    |

Role changes are performed from `/admin/users`.

---

## 🛠️ Common Tasks

### Change site name / logo / contact info
Login as admin → `/admin/settings` → edit and save. Cached in-memory for 30s.

### Add a new property category
`/admin/categories` — set name, slug, deal-type, icon. Then in `/admin/features` decide which amenities are available for that category.

### Grant agency access
1. In `/admin/users`, change a user's role to `agency`
2. In `/admin/agencies`, activate the subscription and set expiry

### Approve a host request
`/admin/host-requests` — approve, and the user is automatically upgraded to `host`.

### Configure per-city price estimator coefficients
Currently seeded as "global" scope. Admins can extend the `price_estimator_config` table (SQL) or build a small admin page for it.

### Reset seed data
Drop the DB (see [Database Setup](#-database-setup)) and reload the home page.

---

## 🚢 Deployment

The project is a standard Next.js 16 app. Deploy anywhere that supports Node.js + PostgreSQL:

- **Vercel + Neon/Supabase**: works out-of-the-box. Set `DATABASE_URL` and `SESSION_SECURE=true`.
- **Docker**: create a Dockerfile with `node:20-alpine`, run `npm ci && npm run build && npm start`.
- **VPS**: `npm run build && npm start` behind Nginx + PM2 (see below).

### Nginx reverse-proxy sample
```nginx
server {
    listen 80;
    server_name amlak.example.com;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### PM2
```bash
pm2 start "npm run start" --name amlak
pm2 save
pm2 startup
```

### Production build
```bash
npm run build
npm run start
```

---

## 🐛 Troubleshooting

### `Failed query: select count(*)::int as c from categories` / `relation "public.categories" does not exist`
You skipped the schema push. Run:
```bash
npx drizzle-kit push
```
and reload the page. The home page will show a friendly setup screen with the exact instructions when this happens.

### After OTP, page redirects back to `/login`
Fixed in the current version. The verify-otp API attaches the cookie directly to the `NextResponse`, and the client does a full page navigation (`window.location.assign`) instead of `router.push`, guaranteeing the cookie is present on the next server request.

If it still happens, ensure `SESSION_SECURE=true` is **not set** in dev (HTTPS only) and that your browser accepts first-party cookies from `localhost:3000`.

### `DATABASE_URL is required`
Copy the example `.env` and make sure the file is at the project root.

### Port 5432 already in use
Another Postgres instance is running. Either stop it or change the port in `.env`.

### Map appears empty
If you have no properties yet, seed will populate 120 sample listings on the first home-page visit. If it still fails, check the browser console — Leaflet needs an internet connection to load tiles from OpenStreetMap.

### Fonts look blocky (missing Vazirmatn)
The layout uses `local("Vazirmatn")` with a fallback to Tahoma. Install Vazirmatn on your OS or add a `@font-face { src: url(...) }` referencing a webfont in `src/app/globals.css`.

---

## 📜 License

Proprietary — © 2026 Amlak-Yab. All rights reserved.

---

## 🙏 Credits

- **Icons**: [iconsax-react](https://iconsax.io/) — Bulk & Bold variants
- **Map**: [Leaflet](https://leafletjs.com/) + [OpenStreetMap](https://www.openstreetmap.org/)
- **Fonts**: [Vazirmatn](https://github.com/rastikerdar/vazirmatn) (Persian)
- **Payment gateway**: [Zarinpal](https://zarinpal.com)
- **SMS providers**: [SMS.ir](https://sms.ir), [Kavenegar](https://kavenegar.com)

---

Made with ❤️ for the Iranian real-estate market.
