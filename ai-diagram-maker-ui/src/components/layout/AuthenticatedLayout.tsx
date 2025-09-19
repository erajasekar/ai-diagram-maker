import { redirect } from 'next/navigation'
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
  const user = await getUser()
  
  if (!user) {
    redirect('/login')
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
