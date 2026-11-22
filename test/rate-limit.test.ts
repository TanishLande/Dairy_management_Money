import { describe, it, expect, beforeEach } from "vitest"
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit"

describe("Rate Limiting Module", () => {
  beforeEach(() => {
    resetRateLimit("test_namespace", "test_user")
  })

  it("permits requests within max attempts", () => {
    const res1 = checkRateLimit("test_namespace", "test_user", 3, 5000)
    expect(res1.success).toBe(true)
    expect(res1.remaining).toBe(2)

    const res2 = checkRateLimit("test_namespace", "test_user", 3, 5000)
    expect(res2.success).toBe(true)
    expect(res2.remaining).toBe(1)

    const res3 = checkRateLimit("test_namespace", "test_user", 3, 5000)
    expect(res3.success).toBe(true)
    expect(res3.remaining).toBe(0)
  })

  it("blocks requests once limit is exceeded", () => {
    for (let i = 0; i < 3; i++) {
      checkRateLimit("test_namespace", "test_user", 3, 5000)
    }

    const blocked = checkRateLimit("test_namespace", "test_user", 3, 5000)
    expect(blocked.success).toBe(false)
    expect(blocked.remaining).toBe(0)
    expect(blocked.message).toContain("Too many requests")
  })

  it("resets limit properly when resetRateLimit is called", () => {
    for (let i = 0; i < 3; i++) {
      checkRateLimit("test_namespace", "test_user", 3, 5000)
    }

    resetRateLimit("test_namespace", "test_user")

    const res = checkRateLimit("test_namespace", "test_user", 3, 5000)
    expect(res.success).toBe(true)
    expect(res.remaining).toBe(2)
  })
})
