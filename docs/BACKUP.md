# DairyBook Backup & Disaster Recovery Guide

This document outlines the backup, restore, and business continuity strategy for **DairyBook**, utilizing both application-level data exports and Neon Postgres cloud primitives (Point-in-Time Restore and Database Branching).

---

## 1. Application-Level Backups

DairyBook provides single-click full data exports accessible directly from **Settings > Full Data Export & Backup** or via authenticated API endpoints.

### Available Formats

1. **ZIP Archive of CSVs (`/api/backup/download?format=zip`)**:
   - Contains 11 individual CSV files formatted with UTF-8 BOM for direct compatibility with Microsoft Excel, LibreOffice, and Google Sheets:
     - `customers.csv`
     - `products.csv`
     - `customer_rates.csv`
     - `orders.csv`
     - `order_items.csv`
     - `daily_ledgers.csv`
     - `monthly_khatas.csv`
     - `payments.csv`
     - `reminder_logs.csv`
     - `settings.csv`
     - `audit_logs.csv`
   - Includes a root `manifest.json` with timestamp, record counts per table, and application schema version.

2. **JSON Full Database Snapshot (`/api/backup/download?format=json`)**:
   - Machine-readable hierarchical JSON structure containing all records and relations, ideal for programmatic data ingestion or offsite cold storage.

### Security & Access Control
- All backup endpoints are guarded by single-owner authentication (`auth()` session check). Unauthenticated attempts return HTTP 401.
- No sensitive secrets (e.g. `AUTH_SECRET`, `OWNER_PASSWORD_HASH`, WhatsApp API tokens) are included in the backup data.

---

## 2. Neon Point-in-Time Restore (PITR)

Neon Postgres continuously captures Write-Ahead Logs (WAL) and storage checkpoints. This enables Point-in-Time Restore (PITR) to any microsecond within your retention window without relying on scheduled pg_dump snapshots.

### When to Use PITR
- Immediate recovery from accidental data deletion (e.g., improper month closure or bulk record deletion).
- Rolling back corrupted ledger entries caused by operational accidents.

### Step-by-Step Restoration via Neon Console

1. Log in to the [Neon Console](https://console.neon.tech).
2. Select the `DairyBook` project.
3. In the left navigation, navigate to **Branches**.
4. Click **Create Branch**.
5. Under **Branch source**, select your production branch (e.g., `main`).
6. Toggle **Time travel (Point-in-Time Restore)**.
7. Select the exact date, hour, minute, and second prior to the incident (e.g., `2026-11-22 14:30:00 IST`).
8. Name the branch (e.g., `recovery-2026-11-22`).
9. Click **Create Branch**. Neon provisions the recovered database branch instantly (typically < 3 seconds) using copy-on-write storage.

### Restoration via Neon CLI

```bash
# Authenticate with Neon CLI
neon auth

# Create a recovery branch at an exact ISO-8601 timestamp
neon branches create \
  --name recovery-2026-11-22 \
  --parent main \
  --timestamp "2026-11-22T09:00:00Z"
```

---

## 3. Neon Database Branching for Zero-Downtime Operations

Neon branches are lightweight, copy-on-write Postgres clones. They consume zero extra storage until changes are written.

### Common Use Cases

1. **Pre-Migration Testing**:
   - Before running `npm run db:push` or applying major schema migrations, create a branch from `main`:
     ```bash
     neon branches create --name pre-migration-test --parent main
     ```
   - Connect your local `.env` to the new branch and test migrations risk-free.

2. **Accident Investigation**:
   - Spin up a branch at the exact time of an audit log alert to inspect historical state while leaving production completely undisturbed.

3. **Promoting a Recovery Branch to Production**:
   - Once data is verified on the recovery branch:
     1. Retrieve the connection string for the recovery branch from the Neon Console.
     2. Update `DATABASE_URL` and `DATABASE_URL_UNPOOLED` in your deployment environment (Vercel, Railway, etc.).
     3. Trigger a redeployment. The application will immediately read from the restored state.

---

## 4. Disaster Recovery Runbook

| Incident | Primary Action | Estimated Recovery Time |
|---|---|---|
| Accidental Customer Deactivation / Rate Change | Review `/settings/audit`, toggle customer active state in `/customers` | < 1 minute |
| Accidental Month Closure or Ledger Mistake | Use `Reopen Month` button on `/monthly-khata` (logged in `audit_logs`) | < 1 minute |
| Catastrophic Data Loss (Accidental Table Drop) | Perform Neon Point-in-Time Restore (PITR) to a new branch, switch `DATABASE_URL` | < 5 minutes |
| Cloud Service Outage | Re-import latest CSV/JSON backup into a secondary Postgres database instance | < 15 minutes |

---

## 5. Routine Backup Checklist for Dairy Owner

- [ ] **Weekly**: Download `dairybook_all_tables_YYYY-MM-DD.zip` from `/settings` to an external storage drive or cloud drive (Google Drive, OneDrive).
- [ ] **Monthly**: Prior to closing each monthly khata, download both the CSV ZIP and JSON full backup.
- [ ] **Quarterly**: Verify Neon PITR retention window in Neon Console (Standard tier offers 7 to 30 days of continuous time-travel).
