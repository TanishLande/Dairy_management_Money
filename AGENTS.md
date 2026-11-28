# AGENTS.md

## PROJECT
**DairyBook** — A web application for a single dairy owner in India to manage daily orders, stock, cashflow, khata (monthly customer ledgers), and payment reminders.

---

## PROBLEM
- The owner gets daily orders for ~15 dairy products (milk, curd, paneer, ghee, butter, buttermilk, etc.). He enters quantity per customer per day; the app auto-calculates the bill (qty x rate) and keeps a daily record.
- At end of each day he records: stock purchased (cost) and money received, split into Cash, UPI, Card/Debit Card.
- Each customer has a monthly khata (ledger): opening balance, total billed, advance paid, payments, closing balance. Monthly bills can reach ~₹2.5 lakh.
- Customers often pay partially (e.g. ₹2.2L of ₹2.5L). The remaining pending balance must be tracked clearly and carried to the next month.
- One button sends a payment reminder message to all customers with pending dues (or to a single customer).

---

## TECH STACK
- **Framework**: Next.js (latest, App Router), TypeScript strict, Tailwind CSS, shadcn/ui, lucide-react
- **Database**: Neon Postgres
- **ORM**: Drizzle ORM + drizzle-kit
- **Driver**: `@neondatabase/serverless` (Pool driver with `ws` package in Node)
- **Validation**: Zod for ALL validation (forms, server actions, env). drizzle-zod may be used as a base for schemas. React Hook Form + `@hookform/resolvers/zod`
- **Utilities & UI**: TanStack Table, Recharts, date-fns, date-fns-tz, next-themes, Vitest
- **Architecture**: Server Actions for mutations, Server Components for data fetching

---

## ENVIRONMENT
Validate all in `/lib/env.ts` with Zod, and keep `.env.example` updated.

- `DATABASE_URL`: Neon pooled connection string (used by the app at runtime)
- `DATABASE_URL_UNPOOLED`: Neon direct connection string (used by drizzle-kit migrations; fall back to `DATABASE_URL` if absent)
- `AUTH_SECRET`: Secret key for session/token signing
- `OWNER_EMAIL`: Owner login email
- `OWNER_PASSWORD_HASH`: Owner login password hash
- Optional messaging keys:
  - `WHATSAPP_TOKEN`
  - `WHATSAPP_PHONE_ID`
  - `MSG91_AUTH_KEY`
  *(All messaging keys are optional; app must work without them)*

---

## DATABASE RULES (Neon + Drizzle)
1. Schema lives in `/db/schema/*.ts`, client in `/db/index.ts`, config in `drizzle.config.ts`, migrations in `/drizzle`.
2. Use the `drizzle-orm/neon-serverless` Pool driver (with the `ws` package in Node) so real transactions work. Use transactions for anything multi-table (save order, close month, record payment).
3. Money is stored as `bigint({ mode: "number" })` in integer **PAISE**. Never floats. Format with a helper using Indian grouping, e.g. `₹2,50,000.00`.
4. Quantities use `numeric(10,3)`. Dates ("day") use date columns in string mode (`YYYY-MM-DD`). Months are stored as text `"YYYY-MM"`. All day/month boundaries use `Asia/Kolkata` (IST).
5. Use `pgEnum` for enums, add indexes and unique constraints, and use Drizzle relations for joins.
6. Scripts in `package.json`: `db:generate`, `db:migrate`, `db:push`, `db:studio`, `db:seed` (seed via `tsx`).

---

## CODE RULES
- Zod schemas shared between client and server live in `/lib/validations`. Every server action validates input with Zod and returns a typed result `{ ok: true, data } | { ok: false, error }`.
- Directory structure:
  - `/app`: Next.js App Router pages and routes
  - `/components`: UI and reusable client/server components
  - `/lib`: Utilities, helpers, validations, and environment configuration
  - `/server`: Server actions, queries, messaging integrations
  - `/db`: Database schema, client connection, and seed scripts
- UI guidelines:
  - Professional, clean, mobile-first design (dairy owner uses a smartphone).
  - Large tap targets and comfortable ergonomics.
  - Light and dark mode support via `next-themes`.
  - Clear loading, empty, and error states.
  - Calm dairy palette (white, soft blue, warm accent).
  - Skeletons and toasts for feedback across all interactions.
- Comments only where logic is non-obvious. No dead code, no placeholder TODOs.

---

## AUTONOMY RULES (Apply to every task)
- **Every future task starts by reading `AGENTS.md` and `docs/PROGRESS.md`.**
- Never ask questions or wait for approval. Make the most reasonable decision, note it in `docs/PROGRESS.md`, and continue.
- If something is blocked (missing `DATABASE_URL`, missing API key, network issue), write the code anyway, skip only the blocked step, log it in `docs/BLOCKERS.md` with the exact command or action to do later, and continue.
- Before finishing each task: run typecheck, lint, and build. Fix all errors. Run tests if they exist. Do not finish with a failing build.
- At the end of each task, append to `docs/PROGRESS.md`: what was built, files added, decisions made, and what the next task can rely on.
- Do not redo or refactor earlier work unless it is broken or required.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
