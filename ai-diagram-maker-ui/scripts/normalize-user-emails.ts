/**
 * Script to normalize all user emails to lowercase
 * This ensures consistency with the case-insensitive email lookup implementation
 * 
 * Run with: npx tsx scripts/normalize-user-emails.ts
 */

import { prismaClient } from '../src/prisma/db'

async function normalizeUserEmails() {
  console.log('🔄 Starting email normalization...')
  
  try {
    // Get all users
    const users = await prismaClient.users.findMany({
      select: {
        id: true,
        email: true,
      },
    })
    
    console.log(`📊 Found ${users.length} users to check`)
    
    let updatedCount = 0
    let skippedCount = 0
    const updates: Array<{ id: string; oldEmail: string; newEmail: string }> = []
    
    // Check each user's email
    for (const user of users) {
      const normalizedEmail = user.email.toLowerCase()
      
      if (user.email !== normalizedEmail) {
        // Email needs normalization
        updates.push({
          id: user.id,
          oldEmail: user.email,
          newEmail: normalizedEmail,
        })
      } else {
        skippedCount++
      }
    }
    
    if (updates.length === 0) {
      console.log('✅ All emails are already normalized!')
      return
    }
    
    console.log(`\n📝 Found ${updates.length} emails that need normalization:`)
    updates.forEach(({ oldEmail, newEmail }) => {
      console.log(`  "${oldEmail}" -> "${newEmail}"`)
    })
    
    console.log('\n🔄 Updating emails...')
    
    // Update emails in a transaction
    await prismaClient.$transaction(
      updates.map(({ id, newEmail }) =>
        prismaClient.users.update({
          where: { id },
          data: { email: newEmail },
        })
      )
    )
    
    updatedCount = updates.length
    
    console.log(`\n✅ Successfully normalized ${updatedCount} email(s)`)
    console.log(`⏭️  Skipped ${skippedCount} email(s) (already normalized)`)
    console.log(`📊 Total processed: ${users.length}`)
    
  } catch (error) {
    console.error('❌ Error normalizing emails:', error)
    throw error
  } finally {
    await prismaClient.$disconnect()
  }
}

// Run the migration
normalizeUserEmails()
  .then(() => {
    console.log('\n✅ Email normalization completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Email normalization failed:', error)
    process.exit(1)
  })

