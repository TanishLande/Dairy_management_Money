import dotenv from "dotenv"
dotenv.config({ path: ".env" })

import { db } from "./index"
import {
  products,
  customers,
  settings,
  messageTemplates,
} from "./schema"
import { eq } from "drizzle-orm"

async function runSeed() {
  console.log("🌱 Starting DairyBook database seed...")

  // 1. Seed Settings (Single row)
  const existingSettings = await db.select().from(settings).limit(1)
  if (existingSettings.length === 0) {
    await db.insert(settings).values({
      dairyName: "Shree Krishna Dairy & Sweets",
      upiId: "shreekrishnadairy@okaxis",
      phone: "9823012345",
      address: "Shop No. 4, Shivaji Chowk, Kothrud, Pune - 411038",
      reminderCooldownDays: 3,
      defaultLanguage: "mr",
    })
    console.log("✓ Default settings row created")
  } else {
    console.log("ℹ Settings row already exists, skipping")
  }

  // 2. Seed 15 Realistic Dairy Products
  const sampleProducts = [
    { name: "Cow Milk (गाय का दूध)", unit: "LITRE" as const, defaultRate: 6000, sortOrder: 1 },
    { name: "Buffalo Milk (भैंस का दूध)", unit: "LITRE" as const, defaultRate: 7500, sortOrder: 2 },
    { name: "Full Cream Milk", unit: "LITRE" as const, defaultRate: 6800, sortOrder: 3 },
    { name: "Toned Milk", unit: "LITRE" as const, defaultRate: 5400, sortOrder: 4 },
    { name: "Fresh Curd / Dahi (दही)", unit: "KG" as const, defaultRate: 8000, sortOrder: 5 },
    { name: "Malai Paneer (पनीर)", unit: "KG" as const, defaultRate: 38000, sortOrder: 6 },
    { name: "Pure Cow Ghee (गाय का घी)", unit: "KG" as const, defaultRate: 65000, sortOrder: 7 },
    { name: "Desi Buffalo Ghee (भैंस का घी)", unit: "KG" as const, defaultRate: 70000, sortOrder: 8 },
    { name: "White Butter / Makhan (मक्खन)", unit: "KG" as const, defaultRate: 55000, sortOrder: 9 },
    { name: "Table Butter (Salted)", unit: "PACKET" as const, defaultRate: 6000, sortOrder: 10 },
    { name: "Fresh Chaas / Buttermilk (छाछ)", unit: "PACKET" as const, defaultRate: 1500, sortOrder: 11 },
    { name: "Masala Chaas", unit: "PACKET" as const, defaultRate: 2000, sortOrder: 12 },
    { name: "Sweet Lassi", unit: "PACKET" as const, defaultRate: 3000, sortOrder: 13 },
    { name: "Amrakhand / Shrikhand", unit: "KG" as const, defaultRate: 28000, sortOrder: 14 },
    { name: "Fresh Khoya / Mawa (मावा)", unit: "KG" as const, defaultRate: 36000, sortOrder: 15 },
  ]

  const existingProducts = await db.select().from(products)
  const existingProductNames = new Set(existingProducts.map((p) => p.name))

  for (const prod of sampleProducts) {
    if (!existingProductNames.has(prod.name)) {
      await db.insert(products).values(prod)
    }
  }
  console.log(`✓ Seeded ${sampleProducts.length} dairy products`)

  // 3. Seed Default Message Templates (EN, HI, MR)
  const templates = [
    {
      language: "en" as const,
      body: "Dear {customer_name}, your DairyBook monthly milk bill for {month} is ₹{amount_due}. Please clear the pending dues via UPI to {upi_id} or cash. Thank you! - {dairy_name}",
      isDefault: true,
    },
    {
      language: "hi" as const,
      body: "नमस्ते {customer_name} जी, {month} माह का आपका दूध एवं डेयरी बिल ₹{amount_due} बकाया है। कृपया UPI ({upi_id}) या नकद द्वारा भुगतान करें। धन्यवाद! - {dairy_name}",
      isDefault: true,
    },
    {
      language: "mr" as const,
      body: "नमस्कार {customer_name}, {month} महिन्याचे आपले दुधाचे बिल ₹{amount_due} शिल्लक आहे. कृपया UPI ({upi_id}) किंवा रोख स्वरूपात जमा करावे. धन्यवाद! - {dairy_name}",
      isDefault: true,
    },
  ]

  const existingTemplates = await db.select().from(messageTemplates)
  const existingTemplateLangs = new Set(existingTemplates.map((t) => t.language))

  for (const tpl of templates) {
    if (!existingTemplateLangs.has(tpl.language)) {
      await db.insert(messageTemplates).values(tpl)
    }
  }
  console.log("✓ Seeded message templates for English, Hindi, and Marathi")

  // 4. Seed ~12 Sample Customers
  const sampleCustomers = [
    {
      name: "Rajesh Patil",
      phone: "9822011111",
      area: "Kothrud",
      city: "Pune",
      pincode: "411038",
      addressLine1: "Flat 402, Sai Heritage, Near Shivaji Statue",
      language: "mr" as const,
      openingBalance: 250000, // ₹2,500
      notes: "Daily morning 2L Cow Milk delivery",
    },
    {
      name: "Amit Sharma",
      phone: "9822022222",
      area: "Erandwane",
      city: "Pune",
      pincode: "411004",
      addressLine1: "B-12, Mayur Colony, Near Dashbhuja Ganpati",
      language: "hi" as const,
      openingBalance: 0,
      notes: "1L Buffalo Milk morning + 500g Dahi on Sundays",
    },
    {
      name: "Sunita Deshmukh",
      phone: "9822033333",
      area: "Karve Nagar",
      city: "Pune",
      pincode: "411052",
      addressLine1: "Plot 18, Hingne Budruk",
      language: "mr" as const,
      openingBalance: 120000, // ₹1,200
      notes: "1.5L Cow Milk daily",
    },
    {
      name: "Vikram Joshi",
      phone: "9822044444",
      area: "Warje",
      city: "Pune",
      pincode: "411058",
      addressLine1: "Row House 7, Aditya Garden City",
      language: "en" as const,
      openingBalance: 500000, // ₹5,000
      notes: "2L Buffalo milk + weekly 1kg Paneer",
    },
    {
      name: "Priya Kulkarni",
      phone: "9822055555",
      area: "Paud Road",
      city: "Pune",
      pincode: "411038",
      addressLine1: "Flat 101, Vedant Vihar",
      language: "mr" as const,
      openingBalance: 0,
      notes: "1L Cow Milk daily morning",
    },
    {
      name: "Anand Shinde",
      phone: "9822066666",
      area: "Deccan",
      city: "Pune",
      pincode: "411004",
      addressLine1: "302 Prabhat Road, Lane 5",
      language: "mr" as const,
      openingBalance: 85000, // ₹850
      notes: "Takes chaas & dahi regularly",
    },
    {
      name: "Ramesh Gupta",
      phone: "9822077777",
      area: "FC Road",
      city: "Pune",
      pincode: "411005",
      addressLine1: "Shop 2, Laxmi Market, Ghole Road",
      language: "hi" as const,
      openingBalance: 180000, // ₹1,800
      notes: "Tea stall vendor, takes 10L Cow milk daily",
    },
    {
      name: "Pooja Pawar",
      phone: "9822088888",
      area: "Model Colony",
      city: "Pune",
      pincode: "411016",
      addressLine1: "Gulmohar Apts, Deep Bungalow Chowk",
      language: "mr" as const,
      openingBalance: 0,
      notes: "1L Cow Milk daily",
    },
    {
      name: "Sanjay Gaikwad",
      phone: "9822099999",
      area: "Aundh",
      city: "Pune",
      pincode: "411007",
      addressLine1: "Row House 4, Parihar Chowk",
      language: "mr" as const,
      openingBalance: 320000, // ₹3,200
      notes: "Sweet maker customer, takes mawa & ghee monthly",
    },
    {
      name: "Kavita More",
      phone: "9822100000",
      area: "Baner",
      city: "Pune",
      pincode: "411045",
      addressLine1: "B-501, Pan Card Club Road",
      language: "en" as const,
      openingBalance: 0,
      notes: "1.5L Cow milk + 1 pkt butter weekly",
    },
    {
      name: "Santosh Jagtap",
      phone: "9822111111",
      area: "Bavdhan",
      city: "Pune",
      pincode: "411021",
      addressLine1: "Surya Niketan, Near Chandani Chowk",
      language: "mr" as const,
      openingBalance: 45000, // ₹450
      notes: "1L Buffalo milk morning",
    },
    {
      name: "Meena Chavan",
      phone: "9822122222",
      area: "Shivajinagar",
      city: "Pune",
      pincode: "411005",
      addressLine1: "Old Agriculture College quarters",
      language: "mr" as const,
      openingBalance: 150000, // ₹1,500
      notes: "2L Cow milk daily",
    },
  ]

  for (const cust of sampleCustomers) {
    const existing = await db
      .select()
      .from(customers)
      .where(eq(customers.phone, cust.phone))
      .limit(1)

    if (existing.length === 0) {
      await db.insert(customers).values(cust)
    }
  }
  console.log(`✓ Seeded ${sampleCustomers.length} sample customers with addresses and opening balances`)

  console.log("✨ Seed completed successfully!")
  process.exit(0)
}

runSeed().catch((err) => {
  console.error("❌ Seed failed with error:", err)
  process.exit(1)
})
