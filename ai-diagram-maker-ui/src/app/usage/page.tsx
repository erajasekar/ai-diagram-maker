'use client'

import { CreditCard, TrendingUp, Calendar, RefreshCw } from 'lucide-react'
import { useCreditDetails, useCanPerformAction } from '@/hooks/useCredits'
import Link from 'next/link'

export default function UsagePage() {
  const { hasCredits, remainingCredits, isLoading, error } = useCreditDetails()
  const { refreshCredits } = useCanPerformAction()

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <div className="text-red-600 mb-2">
              <CreditCard className="w-8 h-8 mx-auto" />
            </div>
            <h2 className="text-lg font-semibold text-red-800 mb-2">Error Loading Usage Data</h2>
            <p className="text-red-600 mb-4">We couldn&apos;t load your credit information. Please try again.</p>
            <button
              onClick={refreshCredits}
              className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Usage & Credits</h1>
              <p className="text-gray-600 mt-1">Monitor your AI diagram generation usage</p>
            </div>
            <Link
              href="/dashboard"
              className="px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto p-6">
        {isLoading ? (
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
        ) : (
          <div className="space-y-6">
            {/* Credit Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Available Credits */}
              <div className="bg-white rounded-lg border p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-2 rounded-full ${hasCredits ? 'bg-green-100' : 'bg-red-100'}`}>
                    <CreditCard className={`w-6 h-6 ${hasCredits ? 'text-green-600' : 'text-red-600'}`} />
                  </div>
                  <button
                    onClick={refreshCredits}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Refresh credit balance"
                  >
                    <RefreshCw className="w-4 h-4 text-gray-500" />
                  </button>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">Available Credits</h3>
                <p className={`text-3xl font-bold ${hasCredits ? 'text-green-600' : 'text-red-600'}`}>
                  {remainingCredits}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {hasCredits ? 'Ready to create diagrams' : 'No credits remaining'}
                </p>
              </div>

              {/* Status */}
              <div className="bg-white rounded-lg border p-6">
                <div className="flex items-center mb-4">
                  <div className={`p-2 rounded-full ${hasCredits ? 'bg-blue-100' : 'bg-gray-100'}`}>
                    <TrendingUp className={`w-6 h-6 ${hasCredits ? 'text-blue-600' : 'text-gray-600'}`} />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">Account Status</h3>
                <p className={`text-lg font-medium ${hasCredits ? 'text-green-600' : 'text-red-600'}`}>
                  {hasCredits ? 'Active' : 'Credits Exhausted'}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {hasCredits ? 'Your account is ready to use' : 'Add credits to continue creating diagrams'}
                </p>
              </div>

              {/* Last Updated */}
              <div className="bg-white rounded-lg border p-6">
                <div className="flex items-center mb-4">
                  <div className="p-2 rounded-full bg-purple-100">
                    <Calendar className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">Last Updated</h3>
                <p className="text-lg font-medium text-gray-900">
                  {new Date().toLocaleDateString()}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Real-time balance
                </p>
              </div>
            </div>

            {/* Usage Guidelines */}
            <div className="bg-white rounded-lg border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">How Credits Work</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-600">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Credit Consumption</h4>
                  <ul className="space-y-1">
                    <li>• 1 credit per AI diagram generation</li>
                    <li>• 1 credit per diagram modification request</li>
                    <li>• No credits for viewing or downloading existing diagrams</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Usage Tips</h4>
                  <ul className="space-y-1">
                    <li>• Be specific in your diagram requests</li>
                    <li>• Use detailed descriptions to avoid iterations</li>
                    <li>• Save frequently used diagram templates</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* No Credits State */}
            {!hasCredits && (
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-6">
                <div className="text-center">
                  <div className="text-purple-600 mb-4">
                    <CreditCard className="w-12 h-12 mx-auto" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Out of Credits</h3>
                  <p className="text-gray-600 mb-4">
                    You&apos;ve used all your available credits. Contact support to add more credits to your account.
                  </p>
                  <div className="text-sm text-gray-500">
                    For credit top-ups and billing questions, please contact our support team.
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
