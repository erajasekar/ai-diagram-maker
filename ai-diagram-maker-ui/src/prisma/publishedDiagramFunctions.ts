import { prismaClient } from './db'
import type { PrismaClient as PrismaClientType } from '@prisma/client'

let _publishedDiagramClient: PrismaClientType | null = null

/**
 * Returns a Prisma client that has the publishedDiagram delegate.
 * Uses prismaClient when available; falls back to standard PrismaClient in Accelerate/edge setups.
 */
function getClient(): PrismaClientType {
  if (prismaClient.publishedDiagram) return prismaClient
  if (_publishedDiagramClient) return _publishedDiagramClient
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PrismaClient: StandardPrismaClass } = require('@prisma/client') as {
    PrismaClient: new (options?: unknown) => PrismaClientType
  }
  _publishedDiagramClient = new StandardPrismaClass() as PrismaClientType
  return _publishedDiagramClient
}

/** Result for owner-facing published status (GET /api/diagrams/[id]/published) */
export interface PublishedDiagramForOwner {
  isPublic: boolean
  aspectRatio: string
  title: string
}

/**
 * Find published diagram metadata for diagram owner.
 * Returns null if not found.
 */
export async function findPublishedDiagramForOwner(
  diagramId: string
): Promise<PublishedDiagramForOwner | null> {
  const row = await getClient().publishedDiagram.findUnique({
    where: { diagramId },
    select: { isPublic: true, aspectRatio: true, title: true },
  })
  return row ?? null
}

/** Result for public image redirect (GET /img/[id]/[filename]) */
export interface PublishedDiagramForRedirect {
  blobUrl: string
  updatedAt: Date
}

/**
 * Find public published diagram for redirect (img route).
 * Returns null if not found or not public.
 */
export async function findPublicPublishedDiagramForRedirect(
  diagramId: string
): Promise<PublishedDiagramForRedirect | null> {
  const row = await getClient().publishedDiagram.findUnique({
    where: { diagramId },
    select: { blobUrl: true, updatedAt: true, isPublic: true },
  })
  if (!row || !row.isPublic) return null
  return { blobUrl: row.blobUrl, updatedAt: row.updatedAt }
}

/**
 * Unpublish a diagram for a user (set isPublic to false).
 */
export async function unpublishDiagram(
  diagramId: string,
  userId: string
): Promise<void> {
  await getClient().publishedDiagram.updateMany({
    where: { diagramId, userId },
    data: {
      isPublic: false,
      updatedAt: new Date(),
    },
  })
}

export interface UpsertPublishedDiagramParams {
  diagramId: string
  userId: string
  blobUrl: string
  title: string
  aspectRatio: string
}

/**
 * Create or update a published diagram record.
 */
export async function upsertPublishedDiagram(
  params: UpsertPublishedDiagramParams
): Promise<void> {
  const { diagramId, userId, blobUrl, title, aspectRatio } = params
  await getClient().publishedDiagram.upsert({
    where: { diagramId },
    create: {
      diagramId,
      userId,
      blobUrl,
      title,
      format: 'png',
      aspectRatio,
      isPublic: true,
    },
    update: {
      blobUrl,
      title,
      isPublic: true,
      aspectRatio,
      updatedAt: new Date(),
    },
  })
}
