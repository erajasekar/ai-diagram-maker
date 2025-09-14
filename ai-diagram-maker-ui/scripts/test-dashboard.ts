#!/usr/bin/env tsx

/**
 * Dashboard functionality test script
 * Tests core dashboard features including workspace and diagram management
 */

import { PrismaClient } from '@prisma/client'
import { 
  createWorkspace, 
  findUserWorkspaces, 
  deleteWorkspace 
} from '../src/prisma/workspaceFunctions'
import { 
  createDiagram, 
  getRecentDiagrams, 
  getAllUserDiagrams,
  searchUserDiagrams,
  getWorkspaceStats
} from '../src/prisma/diagramFunctions'

const prisma = new PrismaClient()

async function testDashboardFunctionality(userId: string) {
  console.log('🧪 Testing Dashboard Functionality...\n')

  try {
    // Test 1: Create test workspace
    console.log('1. Testing workspace creation...')
    const testWorkspace = await createWorkspace({
      userId: userId,
      name: 'Test Workspace',
      description: 'A test workspace for dashboard testing'
    })
    console.log('✅ Workspace created:', testWorkspace.name)

    // Test 2: Get user workspaces
    console.log('\n2. Testing workspace retrieval...')
    const workspaces = await findUserWorkspaces(userId)
    console.log(`✅ Found ${workspaces.length} workspaces`)

    // Test 3: Create test diagram
    console.log('\n3. Testing diagram creation...')
    const testDiagram = await createDiagram({
      title: 'Test Diagram',
      workspaceId: testWorkspace.id,
      initialD2Code: 'A -> B: Test connection',
      changeComment: 'Initial diagram creation'
    })
    console.log('✅ Diagram created:', testDiagram.title)

    // Test 4: Get recent diagrams
    console.log('\n4. Testing recent diagrams...')
    const recentDiagrams = await getRecentDiagrams(userId, 5)
    console.log(`✅ Found ${recentDiagrams.length} recent diagrams`)

    // Test 5: Get all user diagrams
    console.log('\n5. Testing all diagrams retrieval...')
    const allDiagrams = await getAllUserDiagrams(userId)
    console.log(`✅ Found ${allDiagrams.length} total diagrams`)

    // Test 6: Search diagrams
    console.log('\n6. Testing diagram search...')
    const searchResults = await searchUserDiagrams(userId, 'Test', 10)
    console.log(`✅ Found ${searchResults.length} diagrams matching "Test"`)

    // Test 7: Get workspace stats
    console.log('\n7. Testing workspace statistics...')
    const stats = await getWorkspaceStats(testWorkspace.id, userId)
    console.log(`✅ Workspace stats - Diagrams: ${stats?.diagramCount || 0}`)

    // Cleanup: Delete test data
    console.log('\n8. Cleaning up test data...')
    await deleteWorkspace(testWorkspace.id, userId)
    console.log('✅ Test workspace deleted')

    console.log('\n🎉 All dashboard tests passed!')

  } catch (error) {
    console.error('❌ Dashboard test failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

async function checkDatabaseConnection() {
  console.log('🔌 Checking database connection...')
  try {
    await prisma.$connect()
    console.log('✅ Database connection successful')
    
    // Check if required tables exist
    const userCount = await prisma.users.count()
    const workspaceCount = await prisma.workspace.count()
    const diagramCount = await prisma.diagram.count()
    
    console.log(`📊 Database stats:`)
    console.log(`   Users: ${userCount}`)
    console.log(`   Workspaces: ${workspaceCount}`)
    console.log(`   Diagrams: ${diagramCount}`)
    
  } catch (error) {
    console.error('❌ Database connection failed:', error)
    process.exit(1)
  }
}

async function main() {
  console.log('🚀 Dashboard Test Suite\n')
  
  await checkDatabaseConnection()
  console.log()
  
  // Only run full tests if we have actual user data
  const userCount = await prisma.users.count()
  if (userCount === 0) {
    console.log('⚠️  No users found in database. Skipping functional tests.')
    console.log('   Create a user account first, then update TEST_USER_ID in this script.')
  } else {
    // Get first user for testing
    const firstUser = await prisma.users.findFirst()
    if (firstUser) {
      console.log(`Using test user: ${firstUser.email}`)
      // Update TEST_USER_ID and run tests
      await testDashboardFunctionality(firstUser.id)
    }
  }
}

if (require.main === module) {
  main().catch(console.error)
}
