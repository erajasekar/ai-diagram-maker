import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import DiagramChatPage from '@/components/DiagramChatPage'

export default async function DiagramChat() {
  const user = await getUser()
  
  if (!user) {
    redirect('/login')
  }

  return <DiagramChatPage user={user} />
}
