"use server"

import { signIn, signOut } from "@/auth"
import { AuthError } from "next-auth"
import { z } from "zod"
import { actionError, actionSuccess, type ActionResult } from "@/server/types"

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
})

export async function loginAction(
  rawInput: unknown
): Promise<ActionResult<{ success: boolean }>> {
  try {
    const parseRes = loginSchema.safeParse(rawInput)
    if (!parseRes.success) {
      const msg = parseRes.error.issues[0]?.message || "Invalid credentials"
      return actionError(msg)
    }

    const { email, password } = parseRes.data

    await signIn("credentials", {
      email,
      password,
      redirect: false,
    })

    return actionSuccess({ success: true })
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return actionError("Invalid email address or password")
        default:
          return actionError(error.message || "Authentication failed")
      }
    }
    // Check if error is custom rate limit error thrown from authorize
    const msg = error instanceof Error ? error.message : "Authentication error"
    return actionError(msg)
  }
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" })
}
