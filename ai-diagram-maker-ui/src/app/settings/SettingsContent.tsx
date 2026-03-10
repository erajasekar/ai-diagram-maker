'use client'

import { Github, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { ApiKeysSection } from './ApiKeysSection'

export function SettingsContent() {
  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="space-y-8">
        {/* Page Header */}
        <div className="border-b pb-6">
          <h1 className="text-3xl font-bold mb-2">Settings</h1>
          <p className="text-muted-foreground">
            Manage your account settings.
          </p>
        </div>

        {/* Integrations Section */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Github className="w-5 h-5 text-primary" />
            Integrations
          </h2>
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
                <Link href="/settings/connections">
                  Manage Connections
                  <ExternalLink className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* API Keys Section */}
        <ApiKeysSection />
      </div>
    </div>
  )
}
