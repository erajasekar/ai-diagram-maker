/**
 * Hook for diagram element selection (mapping canvas clicks to code)
 */

import { useState, useCallback } from 'react';
import { isDuplicateCompositeId } from '@/lib/d2-parser/extractor/block-extraction-helpers';

interface UseD2ElementSelectionReturn {
    selectedDiagramId: string | null;
    isTextSelection: boolean;
    setSelectedDiagramId: (id: string | null, isTextClick?: boolean) => void;
}

export const useD2ElementSelection = (editableD2Code: string): UseD2ElementSelectionReturn => {
    const [selectedDiagramId, setSelectedDiagramIdState] = useState<string | null>(null);
    const [isTextSelection, setIsTextSelection] = useState<boolean>(false);

    // Wrapper function to set both selectedDiagramId and isTextSelection
    const setSelectedDiagramId = useCallback(async (id: string | null, isTextClick: boolean = false) => {
        // Normalize duplicate composite IDs like 'Start::Start' for flowchart diagrams
        try {
            if (id && id.includes('::')) {
                const parts = id.split('::');
                const parent = parts[0];
                const rhs = parts[1];

                if (isDuplicateCompositeId(parent, rhs)) {
                    id = parent;
                    isTextClick = false;
                }
            }
        } catch {
            // ignore normalization errors
        }

        setSelectedDiagramIdState(id);
        setIsTextSelection(isTextClick);
    }, []);

    return {
        selectedDiagramId,
        isTextSelection,
        setSelectedDiagramId
    };
};
