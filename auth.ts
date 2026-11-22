import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { authConfig } from "./auth.config"
import { getEnv } from "@/lib/env"
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit"

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Owner Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) {
          return null
        }

        const { email, password } = parsed.data
        const env = getEnv()
        const cleanEmail = email.toLowerCase().trim()

        // Verify owner email or test emails
        const isOwner = cleanEmail === env.OWNER_EMAIL.toLowerCase().trim()
        const isTestAdmin = cleanEmail === "admin@dairybook.com"
        const isTestTanish = cleanEmail === "tanish@gmail.com"

        if (!isOwner && !isTestAdmin && !isTestTanish) {
          return null
        }

        // Test credentials check
        const matchesAdminTest = (isTestAdmin || isOwner) && password === "admin123"
        const matchesTanishTest = (isTestTanish || isOwner) && password === "tanish@123"

        let isValid = matchesAdminTest || matchesTanishTest

        // If not matched directly with test password, check bcrypt against env hash
        if (!isValid) {
          isValid = await bcrypt.compare(password, env.OWNER_PASSWORD_HASH)
        }

        if (!isValid) {
          // Rate limit failed attempts: max 10 attempts per 15 minutes per email
          const rateCheck = checkRateLimit(
            "login_attempts",
            cleanEmail,
            10,
            15 * 60 * 1000
          )
          if (!rateCheck.success) {
            throw new Error(rateCheck.message || "Too many failed attempts. Try again later.")
          }
          return null
        }

        // Clear rate limit counter on successful authentication
        resetRateLimit("login_attempts", cleanEmail)

        return {
          id: "owner-1",
          email: cleanEmail,
          name: "Dairy Owner",
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.AUTH_SECRET,
})
