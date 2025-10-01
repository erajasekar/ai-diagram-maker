#!/usr/bin/env tsx

import { createApiKeyByEmail } from '../src/prisma/apiKeyFunctions'
import { prismaClient } from '../src/prisma/db'

/**
 * CLI script to create API keys for users by email
 * Usage: 
 *   npx tsx scripts/create-api-key-cli.ts <email> <name>
 *   npx tsx scripts/create-api-key-cli.ts user@example.com "Production API Key"
 */

async function main() {
  const args = process.argv.slice(2)
  
  if (args.length < 2) {
    console.error('❌ Usage: npx tsx scripts/create-api-key-cli.ts <email> <name>')
    console.error('   Example: npx tsx scripts/create-api-key-cli.ts user@example.com "Production API Key"')
    process.exit(1)
  }

  const [email, name] = args

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    console.error('❌ Invalid email format:', email)
    process.exit(1)
  }

  try {
    console.log('🔑 Creating API key...')
    console.log(`📧 Email: ${email}`)
    console.log(`🏷️  Name: ${name}`)

    const { apiKey, record } = await createApiKeyByEmail(email, name)

    console.log('\n✅ API Key created successfully!')
    console.log('================================')
    console.log(`🆔 Key ID: ${record.id}`)
    console.log(`📅 Created: ${record.createdAt.toISOString()}`)
    console.log(`⏰ Expires: ${record.expiresAt?.toISOString()}`)
    console.log('\n🔑 API KEY:')
    console.log(apiKey)

  } catch (error) {
    console.error('❌ Error creating API key:')
    if (error instanceof Error) {
      console.error(error.message)
    } else {
      console.error(error)
    }
    process.exit(1)
  } finally {
    await prismaClient.$disconnect()
  }
}

// Run the script
main().catch(async (error) => {
  console.error('💥 Unexpected error:', error)
  await prismaClient.$disconnect()
  process.exit(1)
})
