#!/usr/bin/env tsx

import { createApiKeyByEmail } from '../src/prisma/apiKeyFunctions'
import { prismaClient } from '../src/prisma/db'
import * as readline from 'readline'

/**
 * Interactive script to create API keys for users by email
 * Usage: npx tsx scripts/create-api-key.ts
 */

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
})

function askQuestion(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim())
    })
  })
}

async function main() {
  try {
    console.log('🔑 API Key Creation Tool')
    console.log('======================\n')

    // Get email from user
    const email = await askQuestion('Enter user email: ')
    if (!email) {
      console.error('❌ Email is required')
      process.exit(1)
    }

    // Validate email format (basic validation)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      console.error('❌ Invalid email format')
      process.exit(1)
    }

    // Get API key name from user
    const name = await askQuestion('Enter API key name (e.g., "Production App", "Mobile App"): ')
    if (!name) {
      console.error('❌ API key name is required')
      process.exit(1)
    }

    console.log('\n⏳ Creating API key...')

    // Create the API key
    const { apiKey, record } = await createApiKeyByEmail(email, name)

    console.log('\n✅ API Key created successfully!')
    console.log('================================')
    console.log(`📧 User Email: ${email}`)
    console.log(`🏷️  Key Name: ${record.name}`)
    console.log(`🆔 Key ID: ${record.id}`)
    console.log(`📅 Created: ${record.createdAt.toISOString()}`)
    console.log(`⏰ Expires: ${record.expiresAt?.toISOString()}`)
    console.log('\n🔑 API KEY (SAVE THIS SECURELY - IT WON\'T BE SHOWN AGAIN):')
    console.log('=' .repeat(80))
    console.log(apiKey)
    console.log('=' .repeat(80))
    console.log('\n⚠️  IMPORTANT: Store this API key securely. It will not be displayed again!')

  } catch (error) {
    console.error('\n❌ Error creating API key:')
    if (error instanceof Error) {
      console.error(error.message)
    } else {
      console.error(error)
    }
    process.exit(1)
  } finally {
    rl.close()
    await prismaClient.$disconnect()
  }
}

// Handle process termination
process.on('SIGINT', async () => {
  console.log('\n\n👋 Operation cancelled by user')
  rl.close()
  await prismaClient.$disconnect()
  process.exit(0)
})

// Run the script
main().catch(async (error) => {
  console.error('💥 Unexpected error:', error)
  await prismaClient.$disconnect()
  process.exit(1)
})
