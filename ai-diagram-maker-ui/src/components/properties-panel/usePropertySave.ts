/**
 * Hook for debounced property save in properties panel
 * Shared by NodePropertiesBar, EdgePropertiesBar, MarkdownPropertiesBar
 */

import { D2Code } from '@/lib/d2-document';
import { useDebouncedCallback } from '@/hooks/useDebounce';
import type { BlockInfo } from '@/components/editor/hooks/useD2ElementParser';
import { DEBOUNCE_MS } from './constants';
import { registerPropertySaveFlusher } from './property-save-registry';
import { useEffect } from 'react';

export function usePropertySave(
  d2Code: string,
  blockInfo: BlockInfo,
  onCodeUpdate: (newCode: string) => void
) {
  const debounced = useDebouncedCallback(
    (property: string, value: string) => {
      // Skip only when there is no source range (e.g. implicit sequence participants).
      // Synthetic edges have valid startLine/endLine and should be updated.
      if (blockInfo.startLine < 0 || blockInfo.endLine < 0) {
        return;
      }
      const d2 = D2Code.parse(d2Code);
      const selector = d2.at(blockInfo.startLine, blockInfo.endLine);

      if (value) {
        selector.set(property, value);
      } else {
        selector.remove(property);
      }

      onCodeUpdate(d2.toString());
    },
    DEBOUNCE_MS
  );

  useEffect(() => {
    return registerPropertySaveFlusher(debounced.flush);
  }, [debounced.flush]);

  return debounced;
}
