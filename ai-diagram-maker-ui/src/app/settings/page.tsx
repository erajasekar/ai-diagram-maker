import AuthenticatedLayout from '@/components/layout/AuthenticatedLayout'
import { SettingsContent } from './SettingsContent'

/**
 * Settings Page
 *
 * Account settings and API key management.
 */
export default function SettingsPage() {
  return (
    <AuthenticatedLayout
      showBackButton={true}
      backHref="/dashboard"
      hideNewDiagramButton={false}
    >
      <SettingsContent />
    </AuthenticatedLayout>
  )
}
