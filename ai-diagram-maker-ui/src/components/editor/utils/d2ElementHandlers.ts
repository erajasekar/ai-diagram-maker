import { generateUpdatedD2Code } from '@/lib/d2-parser/generator';
import type { D2Element, D2Node } from '@/lib/d2-parser/types';
import type { BlockInfo } from '../hooks/useD2ElementParser';

export function handleSaveElement(
    d2Code: string,
    modifiedElement: D2Element,
    blockInfo: BlockInfo,
    onCodeUpdate: (code: string) => void
): void {
    if (blockInfo.synthetic && blockInfo.insertAtLine !== undefined) {
        const name = modifiedElement.id;
        let label = name;
        if (modifiedElement.type === 'node') {
            const node = modifiedElement.data as D2Node;
            label = node.label || name;
        }
        const lines = d2Code.split(/\r?\n/);
        const insertIdx = Math.max(0, blockInfo.insertAtLine);
        const newNodeLine = label !== name ? `${name}: "${label}"` : `${name}`;
        const newLines = [...lines.slice(0, insertIdx), newNodeLine, ...lines.slice(insertIdx)];
        const updatedCode = newLines.join('\n');
        onCodeUpdate(updatedCode);
        return;
    }

    const updatedCode = generateUpdatedD2Code(
        d2Code,
        modifiedElement,
        blockInfo.startLine,
        blockInfo.endLine
    );

    onCodeUpdate(updatedCode);
}
