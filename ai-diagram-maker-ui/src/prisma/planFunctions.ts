import { prismaClient } from './db'

export interface CreatePlanData {
  userId: string
  workspaceId: string
  content: string
  title?: string
}

export interface UpdatePlanData {
  content?: string
  status?: string
  title?: string
}

export type PlanWithDiagram = Awaited<ReturnType<typeof findPlanById>>

/**
 * Create a new diagram plan
 */
export async function createPlan(data: CreatePlanData) {
  return prismaClient.diagramPlan.create({
    data: {
      userId: data.userId,
      workspaceId: data.workspaceId,
      content: data.content,
      title: data.title,
      status: 'draft',
    },
  })
}

/**
 * Update an existing plan's content, status, or title
 */
export async function updatePlan(planId: string, data: UpdatePlanData) {
  return prismaClient.diagramPlan.update({
    where: { id: planId },
    data: {
      ...(data.content !== undefined && { content: data.content }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.title !== undefined && { title: data.title }),
    },
  })
}

/**
 * Find a plan by its ID
 */
export async function findPlanById(planId: string) {
  return prismaClient.diagramPlan.findUnique({
    where: { id: planId },
    include: {
      diagram: {
        select: {
          id: true,
          title: true,
          revisions: {
            orderBy: { version: 'desc' as const },
            take: 1,
            select: { id: true, version: true, diagramCode: true },
          },
        },
      },
    },
  })
}

/**
 * Find a plan by its linked diagram ID
 */
export async function findPlanByDiagramId(diagramId: string) {
  return prismaClient.diagramPlan.findUnique({
    where: { diagramId },
  })
}

/**
 * Find all plans for a user, optionally filtered by workspace
 */
export async function findUserPlans(userId: string, workspaceId?: string) {
  return prismaClient.diagramPlan.findMany({
    where: {
      userId,
      ...(workspaceId && { workspaceId }),
    },
    orderBy: { updatedAt: 'desc' },
    include: {
      diagram: {
        select: { id: true, title: true },
      },
      workspace: {
        select: { id: true, name: true },
      },
    },
  })
}

/**
 * Link a plan to a diagram after diagram generation
 */
export async function linkPlanToDiagram(planId: string, diagramId: string) {
  return prismaClient.diagramPlan.update({
    where: { id: planId },
    data: { diagramId },
  })
}

/**
 * Delete a plan
 */
export async function deletePlan(planId: string) {
  return prismaClient.diagramPlan.delete({
    where: { id: planId },
  })
}

/**
 * Find plans in a workspace that have no linked diagram (plan-only state)
 */
export async function findUnlinkedPlans(workspaceId: string) {
  return prismaClient.diagramPlan.findMany({
    where: {
      workspaceId,
      diagramId: null,
    },
    orderBy: { updatedAt: 'desc' },
  })
}
