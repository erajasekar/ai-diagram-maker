/**
 * GitHub App Webhook Handler
 * 
 * Handles webhook events from GitHub for GitHub App installation lifecycle:
 * - installation.created - App installed on account/organization
 * - installation.deleted - App uninstalled
 * - installation.suspend - App access suspended
 * - installation.unsuspend - App access restored
 * - installation_repositories.added - Repositories added to installation
 * - installation_repositories.removed - Repositories removed from installation
 * 
 * Webhook events allow us to keep installation status synchronized automatically
 * without polling or manual checks.
 * 
 * Security:
 * - Validates webhook signature using HMAC SHA-256
 * - Rejects unsigned or invalid webhooks
 * 
 * Documentation:
 * https://docs.github.com/en/webhooks/webhook-events-and-payloads#installation
 */

import { NextRequest, NextResponse } from 'next/server'
import { validateWebhookSignature } from '@/lib/server/github-app-service'
import {
  findSourceControlConnectionByInstallationId,
  updateSourceControlRepository,
  deleteSourceControlRepository,
} from '@/prisma/sourceControlFunctions'
import { prismaClient as prisma } from '@/prisma/db'
import {
  syncRepositoriesToDatabase,
} from '@/lib/server/github-api-service'

// Webhook event types we handle
type WebhookEvent =
  | 'installation'
  | 'installation_repositories'

type WebhookAction =
  | 'created'
  | 'deleted'
  | 'suspend'
  | 'unsuspend'
  | 'added'
  | 'removed'

interface WebhookPayload {
  action: WebhookAction
  installation: {
    id: number
    account: {
      login: string
      id: number
      type: 'User' | 'Organization'
      avatar_url: string
    }
  }
  repositories?: Array<{
    id: number
    node_id: string
    name: string
    full_name: string
    private: boolean
  }>
  repositories_added?: Array<{
    id: number
    node_id: string
    name: string
    full_name: string
    private: boolean
  }>
  repositories_removed?: Array<{
    id: number
    node_id: string
    name: string
    full_name: string
    private: boolean
  }>
  sender: {
    login: string
    id: number
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get webhook signature from headers
    const signature = request.headers.get('X-Hub-Signature-256')
    const event = request.headers.get('X-GitHub-Event')
    const deliveryId = request.headers.get('X-GitHub-Delivery')

    console.log('[RAJA] GitHub webhook received:', {
      event,
      deliveryId,
      hasSignature: !!signature,
    })

    if (!signature) {
      console.error('[RAJA] Webhook missing signature')
      return NextResponse.json(
        { error: 'Missing webhook signature' },
        { status: 400 }
      )
    }

    // Get raw body for signature validation
    const body = await request.text()

    // Validate webhook signature (prevents spoofing)
    const isValid = validateWebhookSignature(body, signature)
    if (!isValid) {
      console.error('[RAJA] Webhook signature validation failed')
      return NextResponse.json(
        { error: 'Invalid webhook signature' },
        { status: 401 }
      )
    }

    console.log('[RAJA] Webhook signature validated successfully')

    // Parse payload
    const payload: WebhookPayload = JSON.parse(body)

    // Handle different webhook events
    switch (event) {
      case 'installation':
        await handleInstallationEvent(payload)
        break

      case 'installation_repositories':
        await handleInstallationRepositoriesEvent(payload)
        break

      default:
        console.log('[RAJA] Ignoring unhandled webhook event:', event)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[RAJA] Error processing GitHub webhook:', error)

    return NextResponse.json(
      {
        error: 'Internal Server Error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to process webhook',
      },
      { status: 500 }
    )
  }
}

/**
 * Handle installation lifecycle events
 * - created: App installed on account/organization
 * - deleted: App uninstalled
 * - suspend: App access suspended
 * - unsuspend: App access restored
 */
async function handleInstallationEvent(payload: WebhookPayload): Promise<void> {
  const installationId = String(payload.installation.id)
  const action = payload.action

  console.log('[RAJA] Handling installation event:', {
    action,
    installationId,
    account: payload.installation.account.login,
  })

  const connection = await findSourceControlConnectionByInstallationId(installationId)

  switch (action) {
    case 'created':
      // Installation created (app installed)
      // This should already be handled by the setup route
      // But we can mark it as active if it exists
      if (connection) {
        console.log('[RAJA] Marking installation as active:', installationId)
        await prisma.sourceControlConnection.update({
          where: { id: connection.id },
          data: { isActive: true, updatedAt: new Date() },
        })
      } else {
        console.log('[RAJA] Installation created webhook received but no connection found (will be created by setup route)')
      }
      break

    case 'deleted':
      // Installation deleted (app uninstalled)
      if (connection) {
        console.log('[RAJA] Marking installation as inactive (deleted):', installationId)
        await prisma.sourceControlConnection.update({
          where: { id: connection.id },
          data: { isActive: false, updatedAt: new Date() },
        })
      } else {
        console.log('[RAJA] Installation deleted webhook received but no connection found')
      }
      break

    case 'suspend':
      // Installation suspended
      if (connection) {
        console.log('[RAJA] Marking installation as inactive (suspended):', installationId)
        await prisma.sourceControlConnection.update({
          where: { id: connection.id },
          data: { isActive: false, updatedAt: new Date() },
        })
      }
      break

    case 'unsuspend':
      // Installation unsuspended
      if (connection) {
        console.log('[RAJA] Marking installation as active (unsuspended):', installationId)
        await prisma.sourceControlConnection.update({
          where: { id: connection.id },
          data: { isActive: true, updatedAt: new Date() },
        })
      }
      break

    default:
      console.log('[RAJA] Ignoring unhandled installation action:', action)
  }
}

/**
 * Handle installation repository events
 * - added: Repositories added to installation
 * - removed: Repositories removed from installation
 */
async function handleInstallationRepositoriesEvent(
  payload: WebhookPayload
): Promise<void> {
  const installationId = String(payload.installation.id)
  const action = payload.action

  console.log('[RAJA] Handling installation_repositories event:', {
    action,
    installationId,
  })

  const connection = await findSourceControlConnectionByInstallationId(installationId)

  if (!connection) {
    console.error('[RAJA] Connection not found for installation:', installationId)
    return
  }

  switch (action) {
    case 'added':
      // Repositories added to installation
      if (payload.repositories_added && payload.repositories_added.length > 0) {
        console.log(
          '[RAJA] Syncing',
          payload.repositories_added.length,
          'added repositories'
        )

        // For repositories added via webhook, we should fetch full details
        // For now, just log them - they'll be synced on next repository refresh
        console.log('[RAJA] Repositories added:', payload.repositories_added.map(r => r.full_name))
        
        // TODO: Optionally trigger full repository sync here
        // This would require generating an installation token and fetching full repo details
      }
      break

    case 'removed':
      // Repositories removed from installation
      if (payload.repositories_removed && payload.repositories_removed.length > 0) {
        console.log(
          '[RAJA] Deactivating',
          payload.repositories_removed.length,
          'removed repositories'
        )

        // Mark repositories as inactive by external ID
        for (const repo of payload.repositories_removed) {
          try {
            const existingRepo = await prisma.sourceControlRepository.findFirst({
              where: {
                connectionId: connection.id,
                externalId: String(repo.id),
              },
            })
            if (existingRepo) {
              await prisma.sourceControlRepository.delete({
                where: { id: existingRepo.id },
              })
              console.log('[RAJA] Removed repository:', repo.full_name)
            }
          } catch (error) {
            console.error('[RAJA] Failed to remove repository:', repo.full_name, error)
          }
        }
      }
      break

    default:
      console.log('[RAJA] Ignoring unhandled installation_repositories action:', action)
  }
}

