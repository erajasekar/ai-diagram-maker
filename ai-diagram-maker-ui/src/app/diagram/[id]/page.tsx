import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { getDiagramAction } from '@/app/actions/diagram-actions'
import DiagramChatPage from '@/components/DiagramChatPage'

interface DiagramPageProps {
  params: Promise<{ id: string }>
}

export default async function DiagramPage(props: DiagramPageProps) {
  const params = await props.params
  const user = await getUser()
  
  if (!user) {
    redirect('/login')
  }

  // Handle "new" diagram case
  if (params.id === 'new') {
    return <DiagramChatPage user={user} diagramId="new" />
  }

  // Load existing diagram
  const result = await getDiagramAction(params.id)
  
  if (!result.success || !result.data) {
    // Diagram not found or access denied, redirect to new diagram
    redirect('/diagram/new')
  }

  return (
    <DiagramChatPage 
      user={user} 
      diagramId={params.id}
      initialDiagram={result.data}
    />
  )
}
