import { useState, useCallback, useEffect } from 'react';
import { updateDiagramTitleAction } from '@/app/actions/diagram-actions';

interface UseDiagramTitleProps {
  diagramId: string | null;
  initialTitle?: string;
}

interface UseDiagramTitleReturn {
  title: string;
  isUpdating: boolean;
  updateTitle: (newTitle: string) => Promise<void>;
  setTitle: (title: string) => void;
}

export const useDiagramTitle = ({ 
  diagramId, 
  initialTitle = "New Diagram" 
}: UseDiagramTitleProps): UseDiagramTitleReturn => {
  const [title, setTitle] = useState<string>(initialTitle);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  // Update title when initialTitle changes
  useEffect(() => {
    setTitle(initialTitle);
  }, [initialTitle]);

  const updateTitle = useCallback(async (newTitle: string) => {
    if (!diagramId) {
      throw new Error('Cannot update title: No diagram ID available');
    }

    if (!newTitle.trim()) {
      throw new Error('Title cannot be empty');
    }

    const trimmedTitle = newTitle.trim();
    
    // Don't make server action call if title hasn't changed
    if (trimmedTitle === title) {
      return;
    }

    setIsUpdating(true);
    
    try {
      const result = await updateDiagramTitleAction(diagramId, trimmedTitle);
      
      if (result.success && result.data) {
        setTitle(result.data.title);
        console.log('✅ Diagram title updated successfully:', result.data.title);
      } else {
        throw new Error(result.error || 'Failed to update title');
      }
    } catch (error) {
      console.error('❌ Failed to update diagram title:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  }, [diagramId, title]);

  return {
    title,
    isUpdating,
    updateTitle,
    setTitle
  };
};
