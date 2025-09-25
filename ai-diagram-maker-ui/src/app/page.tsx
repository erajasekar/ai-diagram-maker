import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import Header from '@/components/Header'
import Link from 'next/link'

export default async function HomePage() {
  // Check if user is authenticated
  const user = await getUser()
  
  if (!user) {
    redirect('/login')
  }
  
  // For authenticated users, show a proper home page with header
  return (
    <div className="min-h-screen bg-background">
      <Header user={user} showBackButton={false} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Welcome to AI Diagram Maker
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Create beautiful diagrams with the power of AI
          </p>
          <div className="flex justify-center space-x-4">
            <Link
              href="/diagram/new"
              className="bg-gradient-to-r from-[#1798A3] to-[#355CA8] text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity"
            >
              Create New Diagram
            </Link>
            <Link
              href="/dashboard"
              className="bg-white text-gray-700 border border-gray-300 px-6 py-3 rounded-lg font-medium hover:bg-gray-50 transition-colors"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}