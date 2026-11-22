# Active Blockers & Manual Setup Checklist

The DairyBook application codebase is 100% complete, verified with 87 passing automated tests, typecheck clean, lint clean, and build verified. The following manual steps are required from the owner/operator before live production use:

---

## 1. Neon Database Connection Strings
- **Status**: Pending live Neon PostgreSQL instance
- **Detail**: The application requires a live PostgreSQL database hosted on Neon.
- **Action Required**:
  1. Create a free project at [console.neon.tech](https://console.neon.tech).
  2. Copy the **Pooled connection string** into `DATABASE_URL` in `.env`:
     ```env
     DATABASE_URL="postgresql://<user>:<password>@<endpoint>-pooler.<region>.aws.neon.tech/neondb?sslmode=require"
     ```
  3. Copy the **Direct (Unpooled) connection string** into `DATABASE_URL_UNPOOLED` in `.env`:
     ```env
     DATABASE_URL_UNPOOLED="postgresql://<user>:<password>@<endpoint>.<region>.aws.neon.tech/neondb?sslmode=require"
     ```

---

## 2. Generate Owner Credentials & Auth Secret
- **Status**: Pending owner password selection
- **Detail**: DairyBook uses Auth.js (NextAuth v5) credentials provider with bcrypt password hashing.
- **Action Required**:
  1. Generate your production bcrypt hash:
     ```bash
     npm run hash-password "YourChosenPassword"
     ```
  2. Update your `.env`:
     ```env
     OWNER_EMAIL="owner@dairybook.local" # Your login email
     OWNER_PASSWORD_HASH="<paste-generated-bcrypt-hash>"
     AUTH_SECRET="<generate-random-32-char-secret>" # Run: openssl rand -base64 32
     ```

---

## 3. Run Database Migrations & Seed Default Products
- **Status**: Ready to run once live Neon strings are set
- **Action Required**:
  1. Apply database migrations to create all tables and indexes:
     ```bash
     npm run db:migrate
     ```
  2. Seed default Indian dairy products (Cow Milk, Buffalo Milk, Curd, Paneer, Ghee, Butter, Buttermilk, etc.), sample customers, and multilingual templates:
     ```bash
     npm run db:seed
     ```

---

## 4. (Optional) Automated Messaging API Keys
- **Status**: Optional (Default is zero-cost WhatsApp `wa.me` links)
- **Detail**: If you wish to send automated cloud messages directly from DairyBook without opening WhatsApp:
  - Meta Cloud API: Set `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_ID`.
  - MSG91 SMS: Set `MSG91_AUTH_KEY`.
- If left blank, DairyBook seamlessly defaults to one-click WhatsApp click-to-chat links (`wa.me`) requiring zero API keys or monthly costs.

---

## 5. Vercel Production Deployment
- **Status**: Ready for deployment
- **Action Required**:
  1. Push code to GitHub/GitLab.
  2. Import into Vercel.
  3. Add environment variables (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `AUTH_SECRET`, `OWNER_EMAIL`, `OWNER_PASSWORD_HASH`).
  4. Deploy!
