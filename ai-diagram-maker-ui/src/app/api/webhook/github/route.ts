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
import { validateWebhookSignature, generateInstallationToken } from '@/lib/server/github-app-service'
import {
  findSourceControlConnectionByInstallationId,
  deleteSourceControlConnection,
} from '@/prisma/sourceControlFunctions'
import { listInstallationRepositories, syncRepositoriesToDatabase } from '@/lib/server/github-api-service'
import { prismaClient as prisma } from '@/prisma/db'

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

    if (!signature) {
      console.error('Webhook missing signature')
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
      console.error('Webhook signature validation failed')
      return NextResponse.json(
        { error: 'Invalid webhook signature' },
        { status: 401 }
      )
    }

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
        // Unhandled webhook event - ignore
        break
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error processing GitHub webhook:', error)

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

  const connection = await findSourceControlConnectionByInstallationId(installationId)

  if (!connection) {
    // No connection found - this is normal if app was uninstalled before connection was created
  }

  switch (action) {
    case 'created':
      // Installation created (app installed)
      // This should already be handled by the setup route
      // But we can mark it as active if it exists
      if (connection) {
        await prisma.sourceControlConnection.update({
          where: { id: connection.id },
          data: { isActive: true, updatedAt: new Date() },
        })
      }
      break

    case 'deleted':
      // Installation deleted (app uninstalled)
      // Use hard delete to completely remove connection and all related data
      if (connection) {
        try {
          await deleteSourceControlConnection(connection.id, connection.userId)
        } catch (error) {
          // Handle idempotency - if connection already deleted, continue silently
          if (error instanceof Error && error.message.includes('not found')) {
            // Connection already deleted (idempotent webhook)
          } else {
            console.error('RAJA: Error deleting connection via webhook:', error)
            throw error
          }
        }
      }
      break

    case 'suspend':
      // Installation suspended
      if (connection) {
        await prisma.sourceControlConnection.update({
          where: { id: connection.id },
          data: { isActive: false, updatedAt: new Date() },
        })
      }
      break

    case 'unsuspend':
      // Installation unsuspended
      if (connection) {
        await prisma.sourceControlConnection.update({
          where: { id: connection.id },
          data: { isActive: true, updatedAt: new Date() },
        })
      }
      break

    default:
      // Unhandled installation action
      break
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

  const connection = await findSourceControlConnectionByInstallationId(installationId)

  if (!connection) {
    console.error('Connection not found for installation:', installationId)
    return
  }

  switch (action) {
    case 'added':
      // Repositories added to installation
      // Sync them immediately to database
      if (payload.repositories_added && payload.repositories_added.length > 0) {
        try {
          // Generate installation token to fetch full repository details
          const accessToken = await generateInstallationToken(installationId)
          
          // Fetch all repositories from GitHub API (includes the new ones)
          // Use installation repositories endpoint for GitHub App tokens
          const { repositories: githubRepos } = await listInstallationRepositories(accessToken, {
            perPage: 100,
          })
          
          // Sync all repositories to database (upsert will handle new ones)
          await syncRepositoriesToDatabase(connection.id, githubRepos)
        } catch (error) {
          console.error('RAJA: Failed to sync new repositories:', error)
          // Don't throw - webhook should still return success
        }
      }
      break

    case 'removed':
      // Repositories removed from installation
      if (payload.repositories_removed && payload.repositories_removed.length > 0) {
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
            }
          } catch (error) {
            console.error('Failed to remove repository:', repo.full_name, error)
          }
        }
      }
      break

    default:
      // Unhandled installation_repositories action
      break
  }
}

