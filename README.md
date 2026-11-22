# DairyBook 🥛📖

> Modern, mobile-first web application designed specifically for independent dairy owners in India to effortlessly manage daily customer deliveries, stock procurement, daily cashflow, monthly customer khatas (ledgers), payment collections, and automated payment reminders.

---

## Table of Contents
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Neon Database Setup](#neon-database-setup)
- [Environment Configuration](#environment-configuration)
- [Database Commands](#database-commands)
- [Authentication & Password Hashing](#authentication--password-hashing)
- [Running Locally](#running-locally)
- [Running Tests](#running-tests)
- [Deploying to Vercel](#deploying-to-vercel)
- [Backup & Disaster Recovery](#backup--disaster-recovery)
- [PWA & Offline Behavior](#pwa--offline-behavior)

---

## Features

- **⚡ Fast Daily Order Entry**: Grid interface on desktop, touch-friendly `+/-` quantity cards on mobile with 0.5 step controls, live price calculations, and one-click "Copy yesterday's orders".
- **📊 End-of-Day Ledger**: Single-screen reconciliation of milk stock procurement vs total money received, split by Cash, UPI, and Card, plus operational expense tracking.
- **📒 Monthly Khata (Customer Ledger)**: Replaces physical paper khata books. Real-time ledger mathematics:
  $$\text{Closing Balance} = \text{Opening Balance} + \text{Billed} - \text{Advance Paid} - \text{Payments Received}$$
- **🔔 Smart Payment Reminders**: WhatsApp click-to-chat (`wa.me`) zero-cost messaging default, WhatsApp Cloud API, and MSG91 SMS support. Multilingual templates in English, Hindi, and Marathi with anti-spam cooldown rules.
- **🚨 High-Risk Dues & Ageing Analysis**: Categorizes receivables into 0-15, 16-30, 31-60, and 60+ day buckets with custom alert badges for high debts.
- **🔒 Single-Owner Security & Audit Logs**: NextAuth v5 credentials authentication, bcrypt password hashing, sliding-window rate limiting, and immutable audit logs.
- **📱 Installable Progressive Web App (PWA)**: Works offline as an app on Android and iOS with offline warning guards on order entry.
- **💾 Automated Backups**: Download full database snapshot as a ZIP of UTF-8 CSVs or hierarchical JSON with one click.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | [Next.js 16](https://nextjs.org/) (App Router, Server Actions, Server Components) |
| **Language** | [TypeScript](https://www.typescriptlang.org/) (Strict Mode) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) + [Lucide Icons](https://lucide.dev/) |
| **Database** | [Neon Postgres](https://neon.tech/) (Serverless Postgres with WebSockets & Pooling) |
| **ORM** | [Drizzle ORM](https://orm.drizzle.team/) + `drizzle-kit` |
| **Validation** | [Zod v4](https://zod.dev/) + React Hook Form |
| **Auth** | [Auth.js (NextAuth v5)](https://authjs.dev/) with bcryptjs |
| **Testing** | [Vitest](https://vitest.dev/) (Unit/Integration) + [Playwright](https://playwright.dev/) (E2E) |
| **Timezone** | Strict `Asia/Kolkata` (IST) date normalization |

---

## Prerequisites

- **Node.js**: `v20.x` or `v22.x` (LTS recommended)
- **npm**: `v10.x` or higher
- **Neon Account**: Free tier at [neon.tech](https://neon.tech)

---

## Neon Database Setup

1. Sign up or log in to [Neon Console](https://console.neon.tech).
2. Create a new project:
   - **Project Name**: `dairybook`
   - **Postgres Version**: 16 (or latest)
   - **Region**: Choose the closest region to India (e.g., `ap-southeast-1` Singapore or `eu-central-1` Frankfurt).
3. Once created, navigate to **Dashboard** -> **Connection Details**:
   - Check the **Pooled connection** checkbox to obtain your pooled connection string (`-pooler` suffix in host).
   - Uncheck the **Pooled connection** checkbox to obtain your direct/unpooled connection string.

---

## Environment Configuration

Create a `.env` file in the root directory by copying `.env.example`:

```bash
cp .env.example .env
```

### Environment Variables Guide

| Variable | Description | Where to Obtain |
|---|---|---|
| `DATABASE_URL` | **Neon Pooled Connection String** (used by the Next.js app at runtime). Enables connection pooling over WebSockets. | Neon Dashboard (Check *Pooled connection*) |
| `DATABASE_URL_UNPOOLED` | **Neon Direct Connection String** (used by `drizzle-kit` migration CLI). Drizzle migrations require a direct connection. | Neon Dashboard (Uncheck *Pooled connection*) |
| `AUTH_SECRET` | 32-character secret key for signing session tokens and JWTs. | Run `openssl rand -base64 32` |
| `OWNER_EMAIL` | The dairy owner's login email address. | e.g. `owner@dairybook.local` |
| `OWNER_PASSWORD_HASH` | Bcrypt password hash generated with cost factor 12. | Run `npm run hash-password` |
| `WHATSAPP_TOKEN` | *(Optional)* Meta Cloud API bearer token for automated WhatsApp messaging. | Meta for Developers |
| `WHATSAPP_PHONE_ID` | *(Optional)* Meta Cloud API Phone Number ID. | Meta for Developers |
| `MSG91_AUTH_KEY` | *(Optional)* MSG91 Auth Key for transactional SMS reminders. | MSG91 Dashboard |

> **Note**: The application operates fully without any optional messaging API keys. When absent, DairyBook seamlessly defaults to zero-cost WhatsApp click-to-chat (`wa.me`) links.

---

## Database Commands

Run these npm scripts to manage the database schema and sample data:

```bash
# 1. Generate SQL migration files from Drizzle schema (/db/schema/*.ts)
npm run db:generate

# 2. Apply pending migrations to the Neon database
npm run db:migrate

# 3. Direct schema sync for development (alternative to migrations)
npm run db:push

# 4. Seed database with realistic Indian dairy products & sample customers
npm run db:seed

# 5. Open Drizzle Studio in browser for visual database inspection
npm run db:studio
```

---

## Authentication & Password Hashing

DairyBook uses single-owner authentication. To generate a secure bcrypt password hash for your `.env`:

```bash
# Run the CLI interactive hasher:
npm run hash-password

# Or pass the password directly as an argument:
npm run hash-password "MySecurePassword123"
```

Copy the generated hash into `OWNER_PASSWORD_HASH` in `.env`:

```env
OWNER_PASSWORD_HASH="$2a$12$e8rO27z/yHkG4j9sJ0b..."
```

---

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run database migrations:
   ```bash
   npm run db:migrate
   ```
3. Seed default dairy products:
   ```bash
   npm run db:seed
   ```
4. Start the Next.js Turbopack development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) and log in with your configured `OWNER_EMAIL` and password.

---

## Running Tests

DairyBook includes comprehensive automated test coverage:

```bash
# Run Vitest test suite (87+ unit & integration tests)
npm test

# Run Vitest in interactive watch mode during development
npm run test:watch

# Run Playwright End-to-End lifecycle tests
# (Automatically skips gracefully if live database is unconfigured)
npm run test:e2e
```

### Coverage Highlights
- **Ledger & Khata Math**: Closing balances, partial payments, advance credits, running statement balances.
- **Money Utilities**: Integer paise conversion, Indian grouping (`₹2,50,000.00`), floating-point immunity.
- **Timezone Safety**: Strict `Asia/Kolkata` IST month rollover, leap year checks, midnight boundary stability.
- **Zod Schemas**: Strict input sanitization for orders, ledgers, payments, products, customers, and settings.
- **Security**: Bcrypt hash verification, sliding window rate limiters.

---

## Deploying to Vercel

1. Push your repository to GitHub, GitLab, or Bitbucket.
2. Log in to [Vercel](https://vercel.com) and click **Add New** -> **Project**.
3. Import your DairyBook repository.
4. In the **Environment Variables** section, configure:
   - `DATABASE_URL`: Your Neon Pooled connection string.
   - `DATABASE_URL_UNPOOLED`: Your Neon Direct connection string.
   - `AUTH_SECRET`: Your generated 32-character secret.
   - `OWNER_EMAIL`: Your login email.
   - `OWNER_PASSWORD_HASH`: Your bcrypt hash.
   - Optional: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `MSG91_AUTH_KEY`.
5. Click **Deploy**. Vercel will run `next build` and deploy the application globally.
6. Run database migrations on your Neon production database:
   ```bash
   DATABASE_URL_UNPOOLED="your-production-unpooled-url" npm run db:migrate
   ```

---

## Backup & Disaster Recovery

DairyBook includes full documentation for backup strategies and point-in-time recovery:

- **In-App Export**: Go to **Settings** -> **Data Backup & Export** to download:
  - Complete ZIP of 11 CSV tables formatted with UTF-8 BOM for Microsoft Excel.
  - Complete JSON database dump.
- **Neon Cloud Restores**: See [`docs/BACKUP.md`](docs/BACKUP.md) for step-by-step instructions on Neon Point-in-Time Restore (PITR) and instant database branching.

---

## PWA & Offline Behavior

- **Installation**: Visit DairyBook in Chrome, Edge, or Safari on your mobile phone or desktop, and tap **"Install App"** or **"Add to Home Screen"**.
- **Offline Protection**: If network connectivity drops while entering daily orders, DairyBook displays an offline banner and disables saving until reconnected, preventing lost records or silent corruption.
