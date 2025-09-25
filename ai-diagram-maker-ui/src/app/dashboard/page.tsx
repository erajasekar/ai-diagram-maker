import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { getDashboardDataAction } from '@/app/actions/dashboard-actions'
import { DashboardContent } from '@/components/dashboard/DashboardContent'
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton'
import Header from '@/components/Header'

// Force dynamic rendering since we use cookies for authentication
export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  // Check authentication first, redirect if not authenticated
  const user = await getUser()
  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} showBackButton={false} hideNewDiagramButton={false} />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardWrapper />
      </Suspense>
    </div>
  )
}

async function DashboardWrapper() {
  try {
    const data = await getDashboardDataAction()
    return <DashboardContent initialData={data} />
  } catch (error) {
    console.error('Failed to load dashboard:', error)
    // If it's an auth error, redirect to login
    if (error instanceof Error && error.message === 'Unauthorized') {
      redirect('/login')
    }
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Failed to load dashboard</h1>
          <p className="text-gray-600">Please try refreshing the page</p>
        </div>
      </div>
    )
  }
}
