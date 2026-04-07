import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { getDiagramAction } from '@/app/actions/diagram-actions'
import { isWelcomePromptCardsCompletedForUser } from '@/prisma/userFunctions'
import DiagramChatPage from '@/components/DiagramChatPage'
import AuthenticatedLayout from '@/components/layout/AuthenticatedLayout'

interface DiagramPageProps {
  params: Promise<{ id: string }>
}

export default async function DiagramPage(props: DiagramPageProps) {
  const params = await props.params
  const user = await getUser()
  
  if (!user) {
    redirect('/login')
  }

  const welcomePromptCardsCompleted = await isWelcomePromptCardsCompletedForUser(user.id)

  // Handle "new" diagram case
  if (params.id === 'new') {
    return (
      <AuthenticatedLayout 
        showBackButton={true}
        backHref="/dashboard"
      >
        <DiagramChatPage
          diagramId="new"
          welcomePromptCardsCompleted={welcomePromptCardsCompleted}
        />
      </AuthenticatedLayout>
    )
  }

  // Load existing diagram
  const result = await getDiagramAction(params.id)
  
  if (!result.success || !result.data) {
    // Diagram not found or access denied, redirect to new diagram
    redirect('/diagram/new')
  }

  return (
    <AuthenticatedLayout 
      showBackButton={true}
      backHref="/dashboard"
    >
      <DiagramChatPage 
        diagramId={params.id}
        initialDiagram={result.data}
        welcomePromptCardsCompleted={welcomePromptCardsCompleted}
      />
    </AuthenticatedLayout>
  )
}
