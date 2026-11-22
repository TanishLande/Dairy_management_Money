import { z } from "zod"

export const envSchema = z.object({
  DATABASE_URL: z.string().url("DATABASE_URL must be a valid connection string"),
  DATABASE_URL_UNPOOLED: z
    .string()
    .url("DATABASE_URL_UNPOOLED must be a valid connection string")
    .optional(),
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET must be at least 16 characters long"),
  OWNER_EMAIL: z.string().email("OWNER_EMAIL must be a valid email address"),
  OWNER_PASSWORD_HASH: z.string().min(1, "OWNER_PASSWORD_HASH is required"),
  WHATSAPP_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_ID: z.string().optional(),
  MSG91_AUTH_KEY: z.string().optional(),
})

export type Env = z.infer<typeof envSchema>

let parsedEnv: Env | null = null

export function getEnv(): Env {
  if (parsedEnv) {
    return parsedEnv
  }

  const result = envSchema.safeParse(process.env)

  if (!result.success) {
    if (process.env.SKIP_ENV_VALIDATION === "true") {
      return process.env as unknown as Env
    }

    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n")

    throw new Error(
      `[DairyBook] Invalid or missing environment variables:\n${issues}\nRefer to .env.example.`
    )
  }

  parsedEnv = {
    ...result.data,
    DATABASE_URL_UNPOOLED: result.data.DATABASE_URL_UNPOOLED || result.data.DATABASE_URL,
  }

  return parsedEnv
}

export const env = new Proxy({} as Env, {
  get(_target, prop: keyof Env) {
    const values = getEnv()
    return values[prop]
  },
})
