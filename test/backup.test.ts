import { describe, it, expect } from "vitest"
import { convertTableToCSV } from "@/server/queries/backup"

describe("Data Backup & Export Module", () => {
  it("converts records to valid CSV format with UTF-8 BOM", () => {
    const records = [
      {
        id: "cust-1",
        name: "Ramesh Sharma",
        phone: "9876543210",
        openingBalance: 50000,
        notes: "Morning delivery, 1.5L cow milk",
      },
      {
        id: "cust-2",
        name: "Pooja Patil",
        phone: "9822001122",
        openingBalance: 0,
        notes: null,
      },
    ]

    const csv = convertTableToCSV(records)

    expect(csv.startsWith("\uFEFF")).toBe(true)
    expect(csv).toContain("id,name,phone,openingBalance,notes")
    expect(csv).toContain("cust-1,Ramesh Sharma,9876543210,50000,\"Morning delivery, 1.5L cow milk\"")
    expect(csv).toContain("cust-2,Pooja Patil,9822001122,0,")
  })

  it("handles empty array cleanly", () => {
    const csv = convertTableToCSV([])
    expect(csv).toBe("")
  })
})
