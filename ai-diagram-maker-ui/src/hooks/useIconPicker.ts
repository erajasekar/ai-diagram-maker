/**
 * useIconPicker hook
 * Manages state and logic for the icon picker modal
 */

import { useState, useCallback } from 'react';
import type {
  UseIconPickerReturn,
  SvgNodeClickEvent,
  IconReplacementResult,
} from '@/lib/types/icon-picker.types';
import { replaceNodeIcon, extractNodeIcon, removeNodeIcon } from '@/lib/d2-parser/icon-replacer';
import { ICON_PICKER_UI_CONFIG } from '@/lib/constants/icon-picker-constants';

interface UseIconPickerOptions {
  /**
   * Current D2 code to modify
   */
  d2Code: string;

  /**
   * Callback when D2 code is updated
   */
  onCodeUpdate: (newCode: string) => void;

  /**
   * Optional callback after icon replacement
   */
  onIconReplaced?: (result: IconReplacementResult) => void;
}

/**
 * Hook for managing icon picker modal state and interactions
 */
export function useIconPicker({
  d2Code,
  onCodeUpdate,
  onIconReplaced,
}: UseIconPickerOptions): UseIconPickerReturn {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [currentIconUrl, setCurrentIconUrl] = useState<string | null>(null);

  /**
   * Open the picker for a specific node
   */
  const openPicker = useCallback((nodeId: string, iconUrl?: string | null) => {
    setSelectedNodeId(nodeId);
    setCurrentIconUrl(iconUrl ?? null);
    setIsOpen(true);
  }, []);

  /**
   * Close the picker and reset state
   */
  const closePicker = useCallback(() => {
    setIsOpen(false);
    // Delay reset to allow modal close animation
    setTimeout(() => {
      setSelectedNodeId(null);
      setCurrentIconUrl(null);
    }, ICON_PICKER_UI_CONFIG.MODAL_CLOSE_DELAY_MS);
  }, []);

  /**
   * Select an icon and update D2 code
   */
  const selectIcon = useCallback((iconUrl: string) => {
    if (!selectedNodeId) {
      console.warn('No node selected for icon replacement');
      return;
    }

    try {
      // Replace icon in D2 code
      const updatedCode = replaceNodeIcon(d2Code, selectedNodeId, iconUrl);

      // Create result object
      const result: IconReplacementResult = {
        success: true,
        updatedCode,
        nodeId: selectedNodeId,
        oldIconUrl: currentIconUrl,
        newIconUrl: iconUrl,
      };

      // Update code
      onCodeUpdate(updatedCode);
      // Update local current icon immediately so selection state is in sync
      setCurrentIconUrl(iconUrl);

      // Notify callback if provided
      if (onIconReplaced) {
        onIconReplaced(result);
      }

      // Close picker
      closePicker();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      const result: IconReplacementResult = {
        success: false,
        error: errorMessage,
        nodeId: selectedNodeId,
        oldIconUrl: currentIconUrl,
        newIconUrl: iconUrl,
      };

      console.error('Failed to replace icon:', errorMessage);

      // Notify callback even on error
      if (onIconReplaced) {
        onIconReplaced(result);
      }
    }
  }, [selectedNodeId, d2Code, currentIconUrl, onCodeUpdate, onIconReplaced, closePicker]);

  /**
   * Handle SVG node click events
   */
  const handleSvgNodeClick = useCallback((event: SvgNodeClickEvent) => {
    const { nodeId, iconUrl } = event;

    if (!nodeId) {
      console.warn('Clicked element has no node ID');
      return;
    }

    // Open picker with the clicked node's information
    openPicker(nodeId, iconUrl);
  }, [openPicker]);

  /**
   * Get current icon URL for a specific node from D2 code
   */
  const getCurrentIconUrl = useCallback((nodeId: string, code: string): string | null => {
    return extractNodeIcon(code, nodeId);
  }, []);

  /**
   * Delete icon from the currently selected node
   */
  const deleteIcon = useCallback((nodeId?: string) => {
    // Use provided nodeId or fall back to internal selectedNodeId
    const targetNodeId = nodeId || selectedNodeId;

    if (!targetNodeId) {
      console.warn('No node selected for icon deletion');
      return;
    }

    // Get current icon URL for the target node
    const iconUrl = extractNodeIcon(d2Code, targetNodeId);

    try {
      // Remove icon from D2 code
      const updatedCode = removeNodeIcon(d2Code, targetNodeId);

      // Create result object
      const result: IconReplacementResult = {
        success: true,
        updatedCode,
        nodeId: targetNodeId,
        oldIconUrl: iconUrl,
        newIconUrl: null,
      };

      // Update code
      onCodeUpdate(updatedCode);

      // Notify callback if provided
      if (onIconReplaced) {
        onIconReplaced(result);
      }

      // Close picker
      closePicker();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      const result: IconReplacementResult = {
        success: false,
        error: errorMessage,
        nodeId: targetNodeId,
        oldIconUrl: iconUrl,
        newIconUrl: null,
      };

      console.error('Failed to delete icon:', errorMessage);

      // Notify callback even on error
      if (onIconReplaced) {
        onIconReplaced(result);
      }
    }
  }, [selectedNodeId, d2Code, currentIconUrl, onCodeUpdate, onIconReplaced, closePicker]);

  return {
    isOpen,
    selectedNodeId,
    currentIconUrl,
    openPicker,
    closePicker,
    selectIcon,
    deleteIcon,
    handleSvgNodeClick,
    getCurrentIconUrl,
  };
}
