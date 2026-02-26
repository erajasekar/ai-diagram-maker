/**
 * Hook for debounced property save in properties panel
 * Shared by NodePropertiesBar, EdgePropertiesBar, MarkdownPropertiesBar
 */

import { D2Code } from '@/lib/d2-document';
import { useDebouncedCallback } from '@/hooks/useDebounce';
import type { BlockInfo } from '@/components/editor/hooks/useD2ElementParser';
import { DEBOUNCE_MS } from './constants';

export function usePropertySave(
  d2Code: string,
  blockInfo: BlockInfo,
  onCodeUpdate: (newCode: string) => void
) {
  return useDebouncedCallback(
    (property: string, value: string) => {
      // Synthetic elements (e.g. implicit sequence participants) have no source range
      if (blockInfo.synthetic || blockInfo.startLine < 0 || blockInfo.endLine < 0) {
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
}
