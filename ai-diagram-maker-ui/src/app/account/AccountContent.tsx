'use client'

import { useEffect, useState } from 'react'
import { CreditCard, TrendingUp, Calendar, RefreshCw, User, Shield, ExternalLink, Github } from 'lucide-react'
import { useCreditDetails, useCanPerformAction } from '@/hooks/useCredits'
import { CreditSyncService } from '@/lib/client/credit-sync'
import { SUBSCRIPTION_PLAN_CONSTANTS } from '@/prisma/constants'
import { config } from '@/lib/config'
import { getUserPlanAction, getCustomerPortalUrlAction } from '@/app/actions/dashboard-actions'
import { getSubscriptionStatusMessage } from '@/lib/subscription-utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'

export default function AccountContent() {
  const { hasCredits, remainingCredits, isLoading, error } = useCreditDetails()
  const { refreshCredits } = useCanPerformAction()
  const [planName, setPlanName] = useState<string>('Loading...')
  const [userEmail, setUserEmail] = useState<string>('')
  const [subscriptionId, setSubscriptionId] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [validUntil, setValidUntil] = useState<Date | null>(null)
  const [isLoadingPortal, setIsLoadingPortal] = useState(false)

  // Refresh credit cache when account page loads
  useEffect(() => {
    CreditSyncService.invalidateCreditCache()
    
    // Get user info and plan name from server action
    const fetchUserData = async () => {
      try {
        const data = await getUserPlanAction()
        setPlanName(data.planName)
        setUserEmail(data.email || '')
        setSubscriptionId(data.subscriptionId || null)
        setStatus(data.status)
        setValidUntil(data.validUntil ? new Date(data.validUntil) : null)
      } catch (error) {
        console.error('Error fetching user data:', error)
        setPlanName('Basic Plan')
        setUserEmail('')
        setSubscriptionId(null)
        setStatus(null)
        setValidUntil(null)
      }
    }
    
    fetchUserData()
  }, [])

  // Handler to fetch and open customer portal URL
  const handleManageSubscription = async () => {
    if (!subscriptionId) return

    setIsLoadingPortal(true)
    try {
      const portalUrl = await getCustomerPortalUrlAction(subscriptionId)
      window.open(portalUrl, '_blank', 'noopener,noreferrer')
    } catch (error) {
      console.error('Error opening customer portal:', error)
      // Optionally show a toast or error message to the user
    } finally {
      setIsLoadingPortal(false)
    }
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <Alert variant="destructive" className="text-center">
          <CreditCard className="w-8 h-8 mx-auto mb-2" />
          <AlertDescription>
            <h2 className="text-lg font-semibold mb-2">Error Loading Account Data</h2>
            <p className="mb-4">We couldn&apos;t load your account information. Please try again.</p>
            <Button
              onClick={refreshCredits}
              variant="destructive"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="space-y-8">
        {/* Page Header */}
        <div className="border-b pb-6">
          <h1 className="text-3xl font-bold">Account</h1>
          <p className="text-muted-foreground mt-2">Manage your account settings and view usage information</p>
        </div>

          {/* Account Information Section */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold flex items-center">
              <User className="w-5 h-5 mr-2" />
              Account Information
            </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Email */}
            <Card>
              <CardHeader>
                <div className="flex items-center mb-4">
                  <div className="p-2 rounded-full bg-primary/10">
                    <User className="w-6 h-6 text-primary" />
                  </div>
                </div>
                <CardTitle className="text-lg">Email Address</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-lg font-medium">{userEmail}</p>
                <p className="text-sm text-muted-foreground mt-1">Your primary email address</p>
              </CardContent>
            </Card>

            {/* Subscription Plan */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 rounded-full bg-primary/10">
                    <Shield className="w-6 h-6 text-primary" />
                  </div>
                </div>
                <CardTitle className="text-lg">Current Plan</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="default" className="text-lg font-medium">
                    {planName}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  {getSubscriptionStatusMessage(status, validUntil, planName)}
                </p>
                
                {/* Plan Management Button */}
                {planName === SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME ? (
                  <Button asChild variant="secondary">
                    <a href={config.pricing.pricingPageUrl}>
                      Upgrade Plan
                      <ExternalLink className="w-4 h-4 ml-2" />
                    </a>
                  </Button>
                ) : subscriptionId ? (
                  <Button 
                    variant="secondary" 
                    onClick={handleManageSubscription}
                    disabled={isLoadingPortal}
                  >
                    {isLoadingPortal ? 'Loading...' : 'Manage Subscription'}
                    <ExternalLink className="w-4 h-4 ml-2" />
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* GitHub Connections Section */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold flex items-center">
            <Github className="w-5 h-5 mr-2" />
            Integrations
          </h2>

          <div className="grid grid-cols-1 gap-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 rounded-full bg-primary/10">
                    <Github className="w-6 h-6 text-primary" />
                  </div>
                </div>
                <CardTitle className="text-lg">GitHub Connections</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Manage your connected GitHub accounts and repository access for private diagram generation
                </p>
                <Button asChild variant="secondary">
                  <Link href="/account/connections">
                    Manage Connections
                    <ExternalLink className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Usage Section */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold flex items-center">
            <TrendingUp className="w-5 h-5 mr-2" />
            Usage & Credits
          </h2>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <div className="animate-pulse">
                      <div className="w-8 h-8 bg-muted rounded-full mb-4"></div>
                      <div className="h-4 bg-muted rounded mb-2"></div>
                      <div className="h-6 bg-muted rounded"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Available Credits */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-2 rounded-full ${hasCredits ? 'bg-primary/10' : 'bg-destructive/10'}`}>
                      <CreditCard className={`w-6 h-6 ${hasCredits ? 'text-primary' : 'text-destructive'}`} />
                    </div>
                    <Button
                      onClick={refreshCredits}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Refresh credit balance"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                  </div>
                  <CardTitle className="text-lg">Available Credits</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className={`text-3xl font-bold ${hasCredits ? 'text-primary' : 'text-destructive'}`}>
                    {remainingCredits}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {hasCredits ? 'Ready to create diagrams' : 'No credits remaining'}
                  </p>
                </CardContent>
              </Card>

              {/* Account Status */}
              <Card>
                <CardHeader>
                  <div className="flex items-center mb-4">
                    <div className={`p-2 rounded-full ${hasCredits ? 'bg-primary/10' : 'bg-muted'}`}>
                      <TrendingUp className={`w-6 h-6 ${hasCredits ? 'text-primary' : 'text-muted-foreground'}`} />
                    </div>
                  </div>
                  <CardTitle className="text-lg">Account Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <Badge variant={hasCredits ? "default" : "destructive"} className="text-lg font-medium mb-2">
                    {hasCredits ? 'Active' : 'Credits Exhausted'}
                  </Badge>
                  <p className="text-sm text-muted-foreground mt-1">
                    {hasCredits ? 'Your account is ready to use' : 'Upgrade to continue creating diagrams'}
                  </p>
                </CardContent>
              </Card>

              {/* Last Updated */}
              <Card>
                <CardHeader>
                  <div className="flex items-center mb-4">
                    <div className="p-2 rounded-full bg-accent/10">
                      <Calendar className="w-6 h-6 text-accent" />
                    </div>
                  </div>
                  <CardTitle className="text-lg">Last Updated</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-lg font-medium">
                    {new Date().toLocaleDateString()}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Real-time balance
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
