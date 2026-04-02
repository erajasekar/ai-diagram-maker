import { parseD2Direction } from '@/lib/d2-direction-utils';
import type { IRDirection, MermaidFlowDirection } from '../types';

export function mapToMermaidDirection(d2Direction: ReturnType<typeof parseD2Direction>): MermaidFlowDirection {
    switch (d2Direction) {
        case 'right':
            return 'LR';
        case 'left':
            return 'RL';
        case 'up':
            return 'BT';
        case 'down':
        default:
            return 'TD';
    }
}

export function mermaidEdgeOp(direction: IRDirection): string {
    switch (direction) {
        case '->':
            return '-->';
        case '<-':
            return '<--';
        case '<->':
            return '<-->';
        case '--':
        default:
            return '---';
    }
}
