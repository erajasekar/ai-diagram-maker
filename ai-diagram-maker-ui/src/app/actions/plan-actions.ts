'use server'

import { getUserId } from '@/lib/server/unified-auth'
import {
  createPlan,
  updatePlan,
  findPlanById,
  findPlanByDiagramId,
  findUserPlans,
  linkPlanToDiagram,
  deletePlan,
} from '@/prisma/planFunctions'
import { createDiagram } from '@/prisma/diagramFunctions'

export interface PlanActionResult<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

/**
 * Create a new diagram plan
 */
export async function createPlanAction(input: {
  workspaceId: string
  content: string
  title?: string
}): Promise<PlanActionResult<{ id: string }>> {
  try {
    const userId = await getUserId()
    const plan = await createPlan({
      userId,
      workspaceId: input.workspaceId,
      content: input.content,
      title: input.title,
    })
    return { success: true, data: { id: plan.id } }
  } catch (error) {
    console.error('Failed to create plan:', error)
    return { success: false, error: 'Failed to create plan' }
  }
}

/**
 * Update an existing plan
 */
export async function updatePlanAction(input: {
  planId: string
  content?: string
  status?: string
  title?: string
}): Promise<PlanActionResult<{ id: string }>> {
  try {
    await getUserId()
    const plan = await updatePlan(input.planId, {
      content: input.content,
      status: input.status,
      title: input.title,
    })
    return { success: true, data: { id: plan.id } }
  } catch (error) {
    console.error('Failed to update plan:', error)
    return { success: false, error: 'Failed to update plan' }
  }
}

/**
 * Get a plan by ID
 */
export async function getPlanAction(planId: string): Promise<PlanActionResult<Awaited<ReturnType<typeof findPlanById>>>> {
  try {
    await getUserId()
    const plan = await findPlanById(planId)
    if (!plan) {
      return { success: false, error: 'Plan not found' }
    }
    return { success: true, data: plan }
  } catch (error) {
    console.error('Failed to get plan:', error)
    return { success: false, error: 'Failed to get plan' }
  }
}

/**
 * Get a plan by its linked diagram ID
 */
export async function getPlanByDiagramAction(diagramId: string): Promise<PlanActionResult<Awaited<ReturnType<typeof findPlanByDiagramId>>>> {
  try {
    await getUserId()
    const plan = await findPlanByDiagramId(diagramId)
    return { success: true, data: plan }
  } catch (error) {
    console.error('Failed to get plan by diagram:', error)
    return { success: false, error: 'Failed to get plan' }
  }
}

/**
 * List plans for the current user, optionally filtered by workspace
 */
export async function getWorkspacePlansAction(workspaceId?: string): Promise<PlanActionResult<Awaited<ReturnType<typeof findUserPlans>>>> {
  try {
    const userId = await getUserId()
    const plans = await findUserPlans(userId, workspaceId)
    return { success: true, data: plans }
  } catch (error) {
    console.error('Failed to get workspace plans:', error)
    return { success: false, error: 'Failed to get plans' }
  }
}

/**
 * Generate a diagram from an existing plan:
 * 1. Creates a Diagram record
 * 2. Links the plan to it
 * 3. Sets plan status to 'generating'
 * Returns the new diagram ID for the client to use in the generate chat request.
 */
export async function generateFromPlanAction(input: {
  planId: string
  workspaceId: string
  title: string
  colorThemeId?: string
  colorMode?: string
}): Promise<PlanActionResult<{ diagramId: string }>> {
  try {
    await getUserId()

    const diagram = await createDiagram({
      title: input.title,
      workspaceId: input.workspaceId,
      colorThemeId: input.colorThemeId,
      colorMode: input.colorMode,
    })

    await linkPlanToDiagram(input.planId, diagram.id)
    await updatePlan(input.planId, { status: 'generating' })

    return { success: true, data: { diagramId: diagram.id } }
  } catch (error) {
    console.error('Failed to generate from plan:', error)
    return { success: false, error: 'Failed to generate from plan' }
  }
}

/**
 * Delete a plan
 */
export async function deletePlanAction(planId: string): Promise<PlanActionResult> {
  try {
    await getUserId()
    await deletePlan(planId)
    return { success: true }
  } catch (error) {
    console.error('Failed to delete plan:', error)
    return { success: false, error: 'Failed to delete plan' }
  }
}
