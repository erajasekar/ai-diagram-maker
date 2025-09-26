import { getUser } from '@/lib/auth'
import Header from '@/components/Header'
import { redirect } from 'next/navigation'

interface AuthenticatedLayoutProps {
  children: React.ReactNode
  showBackButton?: boolean
  backHref?: string
  hideNewDiagramButton?: boolean
}

export default async function AuthenticatedLayout({ 
  children, 
  showBackButton,
  backHref,
  hideNewDiagramButton = true
}: AuthenticatedLayoutProps) {
  // Middleware already handles auth redirect, so we can safely get user here
  const user = await getUser()
  
  // This should never happen due to middleware, but just in case
  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-background">
      <Header 
        user={user} 
        showBackButton={showBackButton}
        backHref={backHref}
        hideNewDiagramButton={hideNewDiagramButton}
      />
      <main>
        {children}
      </main>
    </div>
  )
}
