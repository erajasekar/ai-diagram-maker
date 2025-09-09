import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import AuthenticatedChatPage from '@/components/AuthenticatedChatPage'

export default async function ChatPageWrapper() {
  const user = await getUser()
  
  if (!user) {
    redirect('/login')
  }

  return <AuthenticatedChatPage user={user} />
}
