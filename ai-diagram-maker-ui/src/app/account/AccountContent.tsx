'use client'

import { useEffect, useState } from 'react'
import { CreditCard, TrendingUp, Calendar, RefreshCw, User, Shield, ExternalLink } from 'lucide-react'
import { useCreditDetails, useCanPerformAction } from '@/hooks/useCredits'
import { CreditSyncService } from '@/lib/client/credit-sync'
import { SUBSCRIPTION_PLAN_CONSTANTS } from '@/prisma/constants'
import { config } from '@/lib/config'
import { isSunsetModeEnabled, SUNSET_COPY } from '@/lib/sunset'
import { getUserPlanAction, getCustomerPortalUrlAction } from '@/app/actions/dashboard-actions'
import {
  recordSubscriptionCancelReasonAction,
  recordUpgradeClickAction,
} from '@/app/actions/user-event-actions'
import { getSubscriptionStatusMessage } from '@/lib/subscription-utils'
import { SUBSCRIPTION_CANCEL_REASON_OPTIONS } from '@/lib/constants/subscription-cancel-reasons'
import type { SubscriptionCancelReasonKey } from '@/lib/constants/subscription-cancel-reasons'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import {
  appMarketingDialogDescriptionClass,
  appMarketingDialogPrimaryCtaClass,
  appMarketingDialogTitleClass,
  subscriptionPortalDialogContentClassName,
} from '@/lib/constants/app-dialog-styles'

export default function AccountContent() {
  const { hasCredits, remainingCredits, isLoading, error } = useCreditDetails()
  const { refreshCredits } = useCanPerformAction()
  const [planName, setPlanName] = useState<string>('Loading...')
  const [userEmail, setUserEmail] = useState<string>('')
  const [subscriptionId, setSubscriptionId] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [validUntil, setValidUntil] = useState<Date | null>(null)
  const [isLoadingPortal, setIsLoadingPortal] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false)
  const [cancelReasonKey, setCancelReasonKey] = useState<SubscriptionCancelReasonKey | ''>('')
  const [cancelOtherDetail, setCancelOtherDetail] = useState('')
  const [cancelDialogError, setCancelDialogError] = useState<string | null>(null)
  const [cancelDialogStep, setCancelDialogStep] = useState<1 | 2>(1)
  const [updateDialogError, setUpdateDialogError] = useState<string | null>(null)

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

  const openCustomerPortal = async () => {
    if (!subscriptionId) return
    setIsLoadingPortal(true)
    try {
      const portalUrl = await getCustomerPortalUrlAction(subscriptionId)
      window.open(portalUrl, '_blank', 'noopener,noreferrer')
    } catch (error) {
      console.error('Error opening customer portal:', error)
      throw error
    } finally {
      setIsLoadingPortal(false)
    }
  }

  const resetCancelDialogForm = () => {
    setCancelReasonKey('')
    setCancelOtherDetail('')
    setCancelDialogError(null)
    setCancelDialogStep(1)
  }

  const handleCancelStep1Next = () => {
    setCancelDialogError(null)
    if (!cancelReasonKey) {
      setCancelDialogError('Please select a reason for cancelling.')
      return
    }
    if (cancelReasonKey === 'other' && !cancelOtherDetail.trim()) {
      setCancelDialogError('Please describe your reason when selecting Other.')
      return
    }
    setCancelDialogStep(2)
  }

  const handleCancelBackToStep1 = () => {
    setCancelDialogError(null)
    setCancelDialogStep(1)
  }

  const handleCancelDialogOpenChange = (open: boolean) => {
    setCancelDialogOpen(open)
    if (!open) {
      resetCancelDialogForm()
    }
  }

  const handleCancelContinueToPortal = async () => {
    if (!subscriptionId) return
    setCancelDialogError(null)

    if (!cancelReasonKey) {
      setCancelDialogError('Please select a reason for cancelling.')
      return
    }
    if (cancelReasonKey === 'other' && !cancelOtherDetail.trim()) {
      setCancelDialogError('Please describe your reason when selecting Other.')
      return
    }

    setIsLoadingPortal(true)
    try {
      const recorded = await recordSubscriptionCancelReasonAction({
        reasonKey: cancelReasonKey,
        otherDetail: cancelReasonKey === 'other' ? cancelOtherDetail : undefined,
        planName,
      })
      if (!recorded.ok) {
        setCancelDialogError(recorded.error ?? 'Could not save your response. Please try again.')
        return
      }
      const portalUrl = await getCustomerPortalUrlAction(subscriptionId)
      window.open(portalUrl, '_blank', 'noopener,noreferrer')
      setCancelDialogOpen(false)
      resetCancelDialogForm()
    } catch (error) {
      console.error('Error opening customer portal after cancel reason:', error)
      setCancelDialogError('Could not open the billing portal. Please try again.')
    } finally {
      setIsLoadingPortal(false)
    }
  }

  const handleUpdateOpenPortal = async () => {
    if (!subscriptionId) return
    setUpdateDialogError(null)
    try {
      await openCustomerPortal()
      setUpdateDialogOpen(false)
    } catch {
      setUpdateDialogError('Could not open the billing portal. Please try again.')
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
                  isSunsetModeEnabled() ? null : (
                  <Button asChild variant="secondary">
                    <a
                      href={config.pricing.pricingPageUrl}
                      onClick={() => {
                        void recordUpgradeClickAction({
                          location: 'account_page_upgrade_plan_link',
                          action: 'open_pricing_landing_page',
                        })
                      }}
                    >
                      Upgrade Plan
                      <ExternalLink className="w-4 h-4 ml-2" />
                    </a>
                  </Button>
                  )
                ) : subscriptionId ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setCancelDialogOpen(true)}
                      disabled={isLoadingPortal}
                    >
                      Cancel Plan
                      <ExternalLink className="w-4 h-4 ml-2 opacity-70" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setUpdateDialogOpen(true)}
                      disabled={isLoadingPortal}
                    >
                      Update Plan
                      <ExternalLink className="w-4 h-4 ml-2 opacity-70" />
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </div>

        <Dialog open={cancelDialogOpen} onOpenChange={handleCancelDialogOpenChange}>
          <DialogContent className={subscriptionPortalDialogContentClassName()}>
            <DialogHeader className="text-center sm:text-center">
              <DialogTitle className={appMarketingDialogTitleClass}>
                Cancel subscription
              </DialogTitle>
              <DialogDescription className={appMarketingDialogDescriptionClass}>
                {cancelDialogStep === 1 ? (
                  <>
                    Tell us why you are leaving. On the next screen we will show how to finish
                    cancellation in your Lemon Squeezy billing portal.
                  </>
                ) : (
                  <>
                    Open your billing portal and follow the steps below to complete cancellation with
                    Lemon Squeezy.
                  </>
                )}
              </DialogDescription>
            </DialogHeader>

            {cancelDialogStep === 1 ? (
              <div className="space-y-3">
                <Label className="text-sm font-medium">Cancellation reason</Label>
                <div
                  className="grid gap-2"
                  role="radiogroup"
                  aria-label="Cancellation reason"
                >
                  {SUBSCRIPTION_CANCEL_REASON_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      role="radio"
                      aria-checked={cancelReasonKey === opt.key}
                      className={cn(
                        'rounded-md border px-3 py-2.5 text-left text-sm transition-colors',
                        cancelReasonKey === opt.key
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:bg-muted/50'
                      )}
                      onClick={() => setCancelReasonKey(opt.key)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {cancelReasonKey === 'other' && (
                  <div className="space-y-2 pt-1">
                    <Label htmlFor="cancel-other-detail" className="text-sm">
                      Please describe
                    </Label>
                    <Textarea
                      id="cancel-other-detail"
                      value={cancelOtherDetail}
                      onChange={(e) => setCancelOtherDetail(e.target.value)}
                      placeholder="What could we improve?"
                      rows={3}
                      className="resize-none"
                    />
                  </div>
                )}
                {cancelDialogError && (
                  <p className="text-sm text-destructive" role="alert">
                    {cancelDialogError}
                  </p>
                )}
              </div>
            ) : (
              <>
                <Alert className="border-border bg-muted/40">
                  <AlertDescription className="text-sm text-foreground space-y-2">
                    <p>
                      <span className="font-medium">Step 1:</span> We will open your billing portal in a
                      new tab.
                    </p>
                    <p>
                      <span className="font-medium">Step 2:</span> Find your active subscription. If you
                      see your order first, click <span className="font-medium">Manage subscription</span>{' '}
                      to reach the subscription list.
                    </p>
                    <p>
                      <span className="font-medium">Step 3:</span> On your subscription row, click the{' '}
                      <span className="font-medium">three dots (⋯)</span> on the right.
                    </p>
                    <p>
                      <span className="font-medium">Step 4:</span> Choose <span className="font-medium">Cancel</span>{' '}
                      and follow the prompts to finish.
                    </p>
                  </AlertDescription>
                </Alert>
                {cancelDialogError && (
                  <p className="text-sm text-destructive" role="alert">
                    {cancelDialogError}
                  </p>
                )}
              </>
            )}

            <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-center sm:gap-3">
              {cancelDialogStep === 1 ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleCancelDialogOpenChange(false)}
                    className="w-full border-border hover:bg-muted sm:w-auto min-w-[120px]"
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    onClick={handleCancelStep1Next}
                    className={cn('w-full sm:w-auto min-w-[120px]', appMarketingDialogPrimaryCtaClass)}
                  >
                    Next
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancelBackToStep1}
                    disabled={isLoadingPortal}
                    className="w-full border-border hover:bg-muted sm:w-auto min-w-[120px]"
                  >
                    Back
                  </Button>
                  <Button
                    type="button"
                    onClick={() => void handleCancelContinueToPortal()}
                    disabled={isLoadingPortal}
                    className={cn('w-full sm:w-auto min-w-[200px]', appMarketingDialogPrimaryCtaClass)}
                  >
                    {isLoadingPortal ? 'Opening…' : 'Open billing portal'}
                    <ExternalLink className="w-4 h-4 ml-2 opacity-90" />
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog
          open={updateDialogOpen}
          onOpenChange={(open) => {
            setUpdateDialogOpen(open)
            if (!open) setUpdateDialogError(null)
          }}
        >
          <DialogContent className={subscriptionPortalDialogContentClassName()}>
            <DialogHeader className="text-center sm:text-center">
              <DialogTitle className={appMarketingDialogTitleClass}>Update your plan</DialogTitle>
              <DialogDescription className={appMarketingDialogDescriptionClass}>
                Change your subscription (for example upgrade to Max or switch billing period) in
                the Lemon Squeezy customer portal.
              </DialogDescription>
            </DialogHeader>

            <Alert className="border-border bg-muted/40">
              <AlertDescription className="text-sm text-foreground space-y-2">
                <p>
                  <span className="font-medium">Step 1:</span> We will open your billing portal in a
                  new tab.
                </p>
                <p>
                  <span className="font-medium">Step 2:</span> Find your subscription and click the{' '}
                  <span className="font-medium">three dots (⋯)</span> on the right.
                </p>
                <p>
                  <span className="font-medium">Step 3:</span> Choose <span className="font-medium">Update</span>.
                </p>
                <p>
                  <span className="font-medium">Step 4:</span> Under <span className="font-medium">Product</span>, pick
                  your new plan from the dropdown, then click <span className="font-medium">Save</span>.
                </p>
              </AlertDescription>
            </Alert>

            {updateDialogError && (
              <p className="text-sm text-destructive" role="alert">
                {updateDialogError}
              </p>
            )}

            <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-center sm:gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setUpdateDialogOpen(false)}
                disabled={isLoadingPortal}
                className="w-full border-border hover:bg-muted sm:w-auto min-w-[120px]"
              >
                Close
              </Button>
              <Button
                type="button"
                onClick={() => void handleUpdateOpenPortal()}
                disabled={isLoadingPortal}
                className={cn('w-full sm:w-auto min-w-[200px]', appMarketingDialogPrimaryCtaClass)}
              >
                {isLoadingPortal ? 'Opening…' : 'Open billing portal'}
                <ExternalLink className="w-4 h-4 ml-2 opacity-90" />
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Usage Section */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold flex items-center">
            <TrendingUp className="w-5 h-5 mr-2" />
            Usage & Credits
          </h2>

          {isLoading || remainingCredits === undefined ? (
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
                    {remainingCredits ?? '…'}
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
                    {hasCredits
                      ? 'Your account is ready to use'
                      : isSunsetModeEnabled()
                        ? SUNSET_COPY.accountPurchasesClosed
                        : 'Upgrade to continue creating diagrams'}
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
