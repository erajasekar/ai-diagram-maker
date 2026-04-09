/**
 * Type definitions for DiagramChatPage
 */

import type { DiagramWithLatestRevision } from '@/prisma/diagramFunctions';

export interface DiagramChatPageProps {
    diagramId?: string; // "new" for new diagram, actual ID for existing
    initialDiagram?: DiagramWithLatestRevision; // Pre-loaded diagram data
    /** Saved diagram count from `getUserSavedDiagramCount`; auto-tour runs only when this equals 1. */
    savedDiagramCount: number;
    /** True when user has no diagram-linked DiagramConversation rows yet */
    showWelcomePromptCards: boolean;
}
