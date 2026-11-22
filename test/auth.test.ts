import { describe, it, expect } from "vitest"
import bcrypt from "bcryptjs"
import { z } from "zod"

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

describe("Authentication & Hashing", () => {
  it("generates and verifies bcrypt password hash", async () => {
    const plainPassword = "ownerSecretPassword123"
    const hash = await bcrypt.hash(plainPassword, 10)

    expect(hash.startsWith("$2")).toBe(true)

    const matches = await bcrypt.compare(plainPassword, hash)
    expect(matches).toBe(true)

    const wrongMatches = await bcrypt.compare("wrongPassword", hash)
    expect(wrongMatches).toBe(false)
  })

  it("validates credentials schema", () => {
    const valid = credentialsSchema.safeParse({
      email: "owner@dairybook.local",
      password: "secretpassword",
    })
    expect(valid.success).toBe(true)

    const invalidEmail = credentialsSchema.safeParse({
      email: "not-an-email",
      password: "secretpassword",
    })
    expect(invalidEmail.success).toBe(false)

    const emptyPassword = credentialsSchema.safeParse({
      email: "owner@dairybook.local",
      password: "",
    })
    expect(emptyPassword.success).toBe(false)
  })
})
