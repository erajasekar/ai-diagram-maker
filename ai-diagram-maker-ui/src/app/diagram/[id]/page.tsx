import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { getDiagramAction } from '@/app/actions/diagram-actions'
import { countUserDiagramLinkedConversations } from '@/prisma/diagramFunctions'
import DiagramChatPage from '@/components/DiagramChatPage'
import AuthenticatedLayout from '@/components/layout/AuthenticatedLayout'
import { hasUserCompletedOnboardingProductTour } from '@/prisma/userEventFunctions'
import type { DiagramPageProps } from './types'

// Per-user onboarding flags must be fresh (welcome cards, tour completion).
export const dynamic = 'force-dynamic'

export default async function DiagramPage(props: DiagramPageProps) {
  const params = await props.params
  const user = await getUser()
  
  if (!user) {
    redirect('/login')
  }

  const hasCompletedOnboardingProductTour =
    await hasUserCompletedOnboardingProductTour(user.id)
  const diagramLinkedConversationCount = await countUserDiagramLinkedConversations(user.id)
  const showWelcomePromptCards = diagramLinkedConversationCount === 0

  // Handle "new" diagram case
  if (params.id === 'new') {
    return (
      <AuthenticatedLayout 
        showBackButton={true}
        backHref="/dashboard"
      >
        <DiagramChatPage
          diagramId="new"
          hasCompletedOnboardingProductTour={hasCompletedOnboardingProductTour}
          showWelcomePromptCards={showWelcomePromptCards}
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
        hasCompletedOnboardingProductTour={hasCompletedOnboardingProductTour}
        showWelcomePromptCards={showWelcomePromptCards}
      />
    </AuthenticatedLayout>
  )
}
