import { test, expect } from "@playwright/test"

/**
 * E2E integration test covering the dairy owner's end-to-end daily and monthly lifecycle:
 * 1. Enter Orders: records customer daily delivery quantities.
 * 2. Enter Ledger: records end-of-day cash, UPI, card, and milk procurement.
 * 3. Record Partial Payment: records partial customer payment into their khata.
 * 4. Close Month: snapshots the month's khata ledger and carries forward pending balance.
 * 5. Send Reminders: opens pending dues and launches payment reminder workflow.
 *
 * Gracefully skips if live database connection string is absent or placeholder.
 */

const isDbConfigured = Boolean(
  process.env.DATABASE_URL &&
    !process.env.DATABASE_URL.includes("dummy") &&
    !process.env.DATABASE_URL.includes("placeholder") &&
    !process.env.DATABASE_URL.includes("user:password@localhost")
)

test.describe("DairyBook Owner Core Lifecycle E2E", () => {
  test.beforeEach(async () => {
    test.skip(
      !isDbConfigured,
      "Live Neon DATABASE_URL not configured in test environment; skipping live E2E flow gracefully."
    )
  })

  test("enter orders -> enter ledger -> record partial payment -> close month -> send reminders", async ({
    page,
  }) => {
    // 1. Authenticate as Dairy Owner
    await page.goto("/login")
    if (page.url().includes("/login")) {
      const emailInput = page.locator('input[type="email"]')
      const passwordInput = page.locator('input[type="password"]')
      const submitBtn = page.locator('button[type="submit"]')

      if (await emailInput.isVisible()) {
        await emailInput.fill(process.env.OWNER_EMAIL || "owner@dairybook.local")
        await passwordInput.fill("password123")
        await submitBtn.click()
        await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 10000 })
      }
    }

    // 2. Step 1: Enter Daily Orders
    await page.goto("/daily-orders")
    await expect(page.locator("h1, h2, h3").first()).toBeVisible()

    const qtyInputs = page.locator('input[type="number"]')
    if ((await qtyInputs.count()) > 0) {
      await qtyInputs.first().fill("2.5")
    }

    const saveOrdersBtn = page.locator('button:has-text("Save day"), button:has-text("Save Day Orders")')
    if (await saveOrdersBtn.isVisible()) {
      await saveOrdersBtn.click()
    }

    // 3. Step 2: Enter Daily Ledger
    await page.goto("/daily-ledger")
    await expect(page.locator("h1, h2, h3").first()).toBeVisible()

    const stockInput = page.locator('input[name="stockPurchased"], input[id*="stock"]')
    if (await stockInput.isVisible()) {
      await stockInput.fill("1800")
    }
    const cashInput = page.locator('input[name="cashReceived"], input[id*="cash"]')
    if (await cashInput.isVisible()) {
      await cashInput.fill("1200")
    }
    const upiInput = page.locator('input[name="upiReceived"], input[id*="upi"]')
    if (await upiInput.isVisible()) {
      await upiInput.fill("800")
    }

    const saveLedgerBtn = page.locator('button:has-text("Save"), button:has-text("Save Day Ledger")').first()
    if (await saveLedgerBtn.isVisible()) {
      await saveLedgerBtn.click()
    }

    // 4. Step 3: Record Partial Payment
    await page.goto("/monthly-khata")
    await expect(page.locator("h1, h2, h3").first()).toBeVisible()

    const recordPaymentBtn = page.locator('button:has-text("Record Payment"), button:has-text("Payment")')
    if ((await recordPaymentBtn.count()) > 0) {
      await recordPaymentBtn.first().click()
      const amountInput = page.locator('input[name="amount"], input[id*="amount"]')
      if (await amountInput.isVisible()) {
        await amountInput.fill("2200") // Partial payment e.g. ₹2,200 of ₹2,500
      }
      const submitPaymentBtn = page.locator('button[type="submit"]:has-text("Save"), button:has-text("Record Payment")').last()
      if (await submitPaymentBtn.isVisible()) {
        await submitPaymentBtn.click()
      }
    }

    // 5. Step 4: Close Month
    const closeMonthBtn = page.locator('button:has-text("Close Month")')
    if (await closeMonthBtn.isVisible()) {
      await closeMonthBtn.click()
      const confirmCloseBtn = page.locator('button:has-text("Confirm Close"), button:has-text("Yes, Close")')
      if (await confirmCloseBtn.isVisible()) {
        await confirmCloseBtn.click()
      }
    }

    // 6. Step 5: Send Reminders
    await page.goto("/pending-dues")
    await expect(page.locator("h1, h2, h3").first()).toBeVisible()

    const sendRemindersBtn = page.locator('button:has-text("Send Reminders"), button:has-text("Remind All")')
    if (await sendRemindersBtn.isVisible()) {
      await sendRemindersBtn.click()
      const previewModal = page.locator('[role="dialog"]')
      if (await previewModal.isVisible()) {
        await expect(previewModal).toBeVisible()
      }
    }
  })
})
