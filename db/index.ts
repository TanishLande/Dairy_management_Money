import "dotenv/config"
import { Pool, neonConfig } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-serverless"
import ws from "ws"
import * as schema from "./schema"

// Enable WebSockets in Node.js for Neon Pool driver so real transactions work
neonConfig.webSocketConstructor = ws

const connectionString = process.env.DATABASE_URL || ""

const globalForDb = globalThis as unknown as {
  pool: Pool | undefined
  db: ReturnType<typeof drizzle<typeof schema>> | undefined
}

export const pool =
  globalForDb.pool ??
  new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  })

export const db =
  globalForDb.db ??
  drizzle(pool, {
    schema,
  })

if (process.env.NODE_ENV !== "production") {
  globalForDb.pool = pool
  globalForDb.db = db
}

export type Database = typeof db
export { schema }
