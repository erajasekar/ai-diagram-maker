import { getUser } from '@/lib/auth'
import Header from '@/components/Header'

interface AuthenticatedLayoutProps {
  children: React.ReactNode
  title?: string
  showBackButton?: boolean
  backHref?: string
}

export default async function AuthenticatedLayout({ 
  children, 
  title,
  showBackButton,
  backHref 
}: AuthenticatedLayoutProps) {
  // Middleware already handles auth redirect, so we can safely get user here
  const user = await getUser()
  
  // This should never happen due to middleware, but just in case
  if (!user) {
    throw new Error('User not found - middleware should have redirected')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        user={user} 
        title={title}
        showBackButton={showBackButton}
        backHref={backHref}
      />
      <main>
        {children}
      </main>
    </div>
  )
}
