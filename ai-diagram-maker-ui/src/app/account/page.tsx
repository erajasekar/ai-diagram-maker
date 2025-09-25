import { Suspense } from 'react'
import AuthenticatedLayout from '@/components/layout/AuthenticatedLayout'
import AccountContent from './AccountContent'

export default function AccountPage() {
  return (
    <AuthenticatedLayout 
      showBackButton={true}
      backHref="/dashboard"
      hideNewDiagramButton={false}
    >
      <Suspense fallback={<AccountPageSkeleton />}>
        <AccountContent />
      </Suspense>
    </AuthenticatedLayout>
  )
}

function AccountPageSkeleton() {
  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-lg border p-6">
            <div className="animate-pulse">
              <div className="w-8 h-8 bg-gray-200 rounded-full mb-4"></div>
              <div className="h-4 bg-gray-200 rounded mb-2"></div>
              <div className="h-6 bg-gray-200 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
