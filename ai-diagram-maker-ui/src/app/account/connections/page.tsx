import AuthenticatedLayout from '@/components/layout/AuthenticatedLayout'
import { ConnectionsClient } from './ConnectionsClient'

/**
 * Connections Page
 * 
 * Displays all GitHub connections for the current user.
 * Allows users to:
 * - View all connected GitHub accounts
 * - See repository counts and status for each connection
 * - Expand connections to view repositories and workspace associations
 * - Disconnect connections with confirmation
 * - Connect additional GitHub accounts
 */
export default function ConnectionsPage() {
  return (
    <AuthenticatedLayout
      showBackButton={true}
      backHref="/account"
      hideNewDiagramButton={false}
    >
      <ConnectionsClient />
    </AuthenticatedLayout>
  )
}
