import bcrypt from "bcryptjs"
import * as readline from "readline"

async function run() {
  const argPassword = process.argv[2]

  if (argPassword) {
    const hash = await bcrypt.hash(argPassword, 12)
    console.log("\n==================================================")
    console.log("DairyBook Password Hash Generated Successfully")
    console.log("==================================================")
    console.log(`Password: ${argPassword}`)
    console.log(`OWNER_PASSWORD_HASH="${hash}"`)
    console.log("==================================================\n")
    return
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  rl.question("Enter owner password to hash: ", async (plainPassword) => {
    rl.close()
    if (!plainPassword.trim()) {
      console.error("Error: Password cannot be empty.")
      process.exit(1)
    }

    const hash = await bcrypt.hash(plainPassword.trim(), 12)
    console.log("\n==================================================")
    console.log("DairyBook Password Hash Generated Successfully")
    console.log("==================================================")
    console.log(`OWNER_PASSWORD_HASH="${hash}"`)
    console.log("==================================================\n")
  })
}

run().catch((err) => {
  console.error("Hashing failed:", err)
  process.exit(1)
})
