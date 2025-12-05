'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Github, CheckCircle } from 'lucide-react'

interface EmptyConnectionsStateProps {
  onConnect: () => void
}

/**
 * EmptyConnectionsState Component
 * 
 * Displays a friendly empty state when users have no GitHub connections.
 * Explains the benefits of connecting and provides a call-to-action button.
 * 
 * @param onConnect - Callback when user clicks "Connect GitHub" button
 */
export function EmptyConnectionsState({ onConnect }: EmptyConnectionsStateProps) {
  return (
    <Card className="border-2 border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-8 px-6 text-center">
        {/* Icon */}
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Github className="h-6 w-6 text-primary" />
        </div>

        {/* Heading */}
        <h3 className="text-xl font-semibold mb-2">Connect GitHub Account</h3>
        <p className="text-muted-foreground mb-6 text-sm">
          Access your private repositories
        </p>

        {/* Benefits List */}
        <div className="rounded-lg border bg-card p-4 space-y-3 mb-6 w-full max-w-md">
          <div className="flex items-start gap-2.5 text-left">
            <CheckCircle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-sm mb-0.5">Secure & Private</p>
              <p className="text-xs text-muted-foreground">
                Tokens are never stored permanently
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-left">
            <CheckCircle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-sm mb-0.5">Full Control</p>
              <p className="text-xs text-muted-foreground">
                Choose which repositories to grant access
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-left">
            <CheckCircle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-sm mb-0.5">Easy Setup</p>
              <p className="text-xs text-muted-foreground">
                One-time installation per account or organization
              </p>
            </div>
          </div>
        </div>

        {/* Installation Steps */}
        <div className="rounded-lg bg-muted/50 p-4 mb-6 w-full max-w-md">
          <p className="text-sm font-semibold mb-2 text-left">Installation Steps</p>
          <ol className="text-xs text-muted-foreground space-y-1.5 list-decimal list-inside marker:font-medium text-left">
            <li>GitHub opens in a new tab</li>
            <li>Select account or organization</li>
            <li>Choose repositories to access</li>
            <li>Return here to continue</li>
          </ol>
        </div>

        {/* CTA Button */}
        <Button onClick={onConnect} className="gap-2 mb-4">
          <Github className="h-4 w-4" />
          Connect Account
        </Button>

        {/* Help Text */}
        <p className="text-xs text-muted-foreground">
          You can connect multiple GitHub accounts and switch between them at any time
        </p>
      </CardContent>
    </Card>
  )
}

