import { defineConfig } from "drizzle-kit"
import dotenv from "dotenv"

dotenv.config({ path: ".env" })

const connectionString =
  process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || ""

export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    url: connectionString,
  },
  strict: true,
  verbose: true,
})
