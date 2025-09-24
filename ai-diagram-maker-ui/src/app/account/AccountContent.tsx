'use client'

import { useEffect, useState } from 'react'
import { CreditCard, TrendingUp, Calendar, RefreshCw, User, Shield } from 'lucide-react'
import { useCreditDetails, useCanPerformAction } from '@/hooks/useCredits'
import { CreditSyncService } from '@/lib/client/credit-sync'
import { getUserPlanName } from '@/prisma/subscriptionFunctions'
import { createClient } from '@/lib/supabase/client'

export default function AccountContent() {
  const { hasCredits, remainingCredits, isLoading, error } = useCreditDetails()
  const { refreshCredits } = useCanPerformAction()
  const [planName, setPlanName] = useState<string>('Loading...')
  const [userEmail, setUserEmail] = useState<string>('')
  const supabase = createClient()

  // Refresh credit cache when account page loads
  useEffect(() => {
    CreditSyncService.invalidateCreditCache()
    
    // Get user info and plan name
    const fetchUserData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          setUserEmail(user.email || '')
          
          // Fetch plan name from server
          const response = await fetch('/api/user/plan-name')
          if (response.ok) {
            const data = await response.json()
            setPlanName(data.planName)
          } else {
            setPlanName('Basic Plan')
          }
        }
      } catch (error) {
        console.error('Error fetching user data:', error)
        setPlanName('Basic Plan')
      }
    }
    
    fetchUserData()
  }, [supabase.auth])

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <div className="text-red-600 mb-2">
            <CreditCard className="w-8 h-8 mx-auto" />
          </div>
          <h2 className="text-lg font-semibold text-red-800 mb-2">Error Loading Account Data</h2>
          <p className="text-red-600 mb-4">We couldn&apos;t load your account information. Please try again.</p>
          <button
            onClick={refreshCredits}
            className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="space-y-8">
        {/* Page Header */}
        <div className="border-b border-gray-200 pb-6">
          <h1 className="text-3xl font-bold text-gray-900">Account</h1>
          <p className="text-gray-600 mt-2">Manage your account settings and view usage information</p>
        </div>

        {/* Account Information Section */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center">
            <User className="w-5 h-5 mr-2" />
            Account Information
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Email */}
            <div className="bg-white rounded-lg border p-6">
              <div className="flex items-center mb-4">
                <div className="p-2 rounded-full bg-blue-100">
                  <User className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Email Address</h3>
              <p className="text-lg font-medium text-gray-700">{userEmail}</p>
              <p className="text-sm text-gray-500 mt-1">Your primary email address</p>
            </div>

            {/* Subscription Plan */}
            <div className="bg-white rounded-lg border p-6">
              <div className="flex items-center mb-4">
                <div className="p-2 rounded-full bg-green-100">
                  <Shield className="w-6 h-6 text-green-600" />
                </div>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Current Plan</h3>
              <p className="text-lg font-medium text-green-600">{planName}</p>
              <p className="text-sm text-gray-500 mt-1">Your active subscription plan</p>
            </div>
          </div>
        </div>

        {/* Usage Section */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2" />
            Usage & Credits
          </h2>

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

              {/* Account Status */}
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
          )}
        </div>
      </div>
    </div>
  )
}
