interface RateLimitRecord {
  count: number
  resetTime: number
}

// In-memory sliding window stores
const rateLimitStores = new Map<string, Map<string, RateLimitRecord>>()

/**
 * Basic in-memory rate limiter for server actions and auth endpoints.
 * @param namespace Namespace for the action (e.g. "auth_login", "bulk_reminders")
 * @param key Unique identifier (e.g. user IP, email)
 * @param maxAttempts Maximum allowed attempts in the window
 * @param windowMs Window duration in milliseconds
 */
export function checkRateLimit(
  namespace: string,
  key: string,
  maxAttempts: number,
  windowMs: number
): { success: boolean; remaining: number; resetTime: number; message?: string } {
  const now = Date.now()

  let store = rateLimitStores.get(namespace)
  if (!store) {
    store = new Map<string, RateLimitRecord>()
    rateLimitStores.set(namespace, store)
  }

  const record = store.get(key)

  if (!record || now > record.resetTime) {
    // Window expired or first attempt
    store.set(key, {
      count: 1,
      resetTime: now + windowMs,
    })
    return {
      success: true,
      remaining: maxAttempts - 1,
      resetTime: now + windowMs,
    }
  }

  if (record.count >= maxAttempts) {
    const waitSeconds = Math.ceil((record.resetTime - now) / 1000)
    return {
      success: false,
      remaining: 0,
      resetTime: record.resetTime,
      message: `Too many requests. Please wait ${waitSeconds} seconds before retrying.`,
    }
  }

  record.count += 1
  store.set(key, record)

  return {
    success: true,
    remaining: maxAttempts - record.count,
    resetTime: record.resetTime,
  }
}

/**
 * Resets a rate limit counter (e.g. after successful login).
 */
export function resetRateLimit(namespace: string, key: string): void {
  const store = rateLimitStores.get(namespace)
  if (store) {
    store.delete(key)
  }
}
