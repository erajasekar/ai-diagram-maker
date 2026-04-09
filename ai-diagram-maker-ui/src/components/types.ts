/**
 * Type definitions for DiagramChatPage
 */

import type { DiagramWithLatestRevision } from '@/prisma/diagramFunctions';

export interface DiagramChatPageProps {
    diagramId?: string; // "new" for new diagram, actual ID for existing
    initialDiagram?: DiagramWithLatestRevision; // Pre-loaded diagram data
    /** Diagrams in this user's workspaces; coach marks are suppressed when this is greater than 0. */
    savedDiagramCount: number;
    /** True when user has no diagram-linked DiagramConversation rows yet */
    showWelcomePromptCards: boolean;
}
