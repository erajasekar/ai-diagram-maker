import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { getDiagramAction } from '@/app/actions/diagram-actions'
import DiagramChatPage from '@/components/DiagramChatPage'
import AuthenticatedLayout from '@/components/layout/AuthenticatedLayout'

interface DiagramPageProps {
  params: Promise<{ id: string }>
}

export default async function DiagramPage(props: DiagramPageProps) {
  const params = await props.params
  const user = await getUser()
  
  console.log('RAJA: DiagramPage - Starting page load with params:', params);
  
  if (!user) {
    console.log('RAJA: DiagramPage - No user found, redirecting to login');
    redirect('/login')
  }

  // Handle "new" diagram case
  if (params.id === 'new') {
    console.log('RAJA: DiagramPage - Loading new diagram page');
    return (
      <AuthenticatedLayout 
        showBackButton={true}
        backHref="/dashboard"
      >
        <DiagramChatPage diagramId="new" />
      </AuthenticatedLayout>
    )
  }

  console.log('RAJA: DiagramPage - Loading existing diagram with ID:', params.id);
  
  // Load existing diagram
  const result = await getDiagramAction(params.id)
  
  console.log('RAJA: DiagramPage - getDiagramAction result:', {
    success: result.success,
    hasData: !!result.data,
    diagramId: result.data?.id,
    diagramTitle: result.data?.title
  });
  
  if (!result.success || !result.data) {
    // Diagram not found or access denied, redirect to new diagram
    console.log('RAJA: DiagramPage - Diagram not found or access denied, redirecting to new');
    redirect('/diagram/new')
  }

  console.log('RAJA: DiagramPage - Successfully loaded diagram, rendering DiagramChatPage');
  
  return (
    <AuthenticatedLayout 
      showBackButton={true}
      backHref="/dashboard"
    >
      <DiagramChatPage 
        diagramId={params.id}
        initialDiagram={result.data}
      />
    </AuthenticatedLayout>
  )
}
