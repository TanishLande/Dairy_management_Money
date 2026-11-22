import "dotenv/config"
import { migrate } from "drizzle-orm/neon-serverless/migrator"
import { db, pool } from "../db"

async function main() {
  console.log("Using DATABASE_URL:", process.env.DATABASE_URL?.substring(0, 30) + "...")
  console.log("Applying migrations to Neon database...")
  try {
    await migrate(db, { migrationsFolder: "./drizzle" })
    console.log("Migrations applied successfully!")
  } catch (err) {
    console.error("Migration failed:", err)
  } finally {
    await pool.end()
  }
}

main()
