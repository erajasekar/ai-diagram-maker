/**
 * Type definitions for DiagramChatPage
 */

import type { DiagramWithLatestRevision } from '@/prisma/diagramFunctions';

export interface DiagramChatPageProps {
    diagramId?: string; // "new" for new diagram, actual ID for existing
    initialDiagram?: DiagramWithLatestRevision; // Pre-loaded diagram data
    /** Saved diagram count from `getUserSavedDiagramCount` (e.g. prompt-card / analytics context). */
    savedDiagramCount: number;
    /** After the product tour is finished or skipped, auto-tour is suppressed until the next full load. */
    hasCompletedOnboardingProductTour: boolean;
    /** True when user has no diagram-linked DiagramConversation rows yet */
    showWelcomePromptCards: boolean;
}
