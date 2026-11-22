import { auth } from "@/auth"

/**
 * Checks if the request is from an authenticated owner session.
 * Used at the top of server actions.
 */
export async function isAuthenticated(): Promise<boolean> {
  const session = await auth()
  return !!session?.user
}
