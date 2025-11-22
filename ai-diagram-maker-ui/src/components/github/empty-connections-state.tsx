'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Github, Lock, RefreshCw, Zap } from 'lucide-react'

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
      <CardContent className="flex flex-col items-center justify-center py-12 px-6 text-center">
        {/* Icon */}
        <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Github className="h-8 w-8 text-primary" />
        </div>

        {/* Heading */}
        <h3 className="text-xl font-semibold mb-2">No GitHub Connections</h3>
        <p className="text-muted-foreground mb-8 max-w-md">
          Connect your GitHub account to generate diagrams from private repositories
        </p>

        {/* Benefits List */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 w-full max-w-2xl">
          <div className="flex flex-col items-center text-center p-4 rounded-lg bg-muted/50">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Lock className="h-5 w-5 text-primary" />
            </div>
            <h4 className="font-medium mb-1 text-sm">Secure Access</h4>
            <p className="text-xs text-muted-foreground">
              Tokens generated on-demand, never stored permanently
            </p>
          </div>

          <div className="flex flex-col items-center text-center p-4 rounded-lg bg-muted/50">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <RefreshCw className="h-5 w-5 text-primary" />
            </div>
            <h4 className="font-medium mb-1 text-sm">Automatic Sync</h4>
            <p className="text-xs text-muted-foreground">
              Repository access updates automatically via webhooks
            </p>
          </div>

          <div className="flex flex-col items-center text-center p-4 rounded-lg bg-muted/50">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <h4 className="font-medium mb-1 text-sm">Easy Setup</h4>
            <p className="text-xs text-muted-foreground">
              One-time installation per GitHub account or organization
            </p>
          </div>
        </div>

        {/* CTA Button */}
        <Button onClick={onConnect} size="lg" className="gap-2">
          <Github className="h-5 w-5" />
          Connect GitHub Account
        </Button>

        {/* Help Text */}
        <p className="text-xs text-muted-foreground mt-6">
          You can connect multiple GitHub accounts and switch between them at any time
        </p>
      </CardContent>
    </Card>
  )
}

