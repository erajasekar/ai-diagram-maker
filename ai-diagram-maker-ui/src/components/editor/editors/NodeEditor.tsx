"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Node } from '@/lib/d2-parser/types';
import type { NodeEditorProps } from '../types/editor-types';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import Image from 'next/image';
import { FormField, ColorPickerField, StyleSection, SimpleInputField } from './components/FormFields';
import { DEFAULT_STYLES } from './style-defaults';
import { IconShapeHint } from './components/IconShapeHint';
import { ShapeSelectItem } from './components/ShapeSelectItem';
import { shouldShowIconShapeHint } from '@/lib/services/icon-shape-utils';
export function NodeEditor({ element, onChange, isStructuredDiagram, isSequenceDiagram, diagramType }: NodeEditorProps) {
    const node = element.data as D2Node;
    // Always use default style for synthetic sequence nodes if style is missing or empty
    const isSyntheticSequence = isSequenceDiagram && (!node.style || Object.keys(node.style).length === 0);
    const defaultStyle = { fill: DEFAULT_STYLES.sequence.fill, stroke: DEFAULT_STYLES.sequence.stroke, 'stroke-width': DEFAULT_STYLES.sequence.strokeWidth };
    const style = isSyntheticSequence ? defaultStyle : (node.style || {});
    // Field editors for class/uml diagrams
    const diagramIsClass = diagramType === 'class';
    // For class/uml diagrams, default heading fill to black and body (stroke) to white unless explicitly set
    const displayStyle = diagramIsClass
        ? { ...style, fill: style.fill ?? DEFAULT_STYLES.fontColor, stroke: style.stroke ?? DEFAULT_STYLES.fill }
        : style;

    // For sequence diagrams, ensure shape is always set to rectangle if missing
    const effectiveShape = isSequenceDiagram && !node.shape ? 'rectangle' : node.shape;

    const updateNode = (updates: Partial<D2Node>) => {
        onChange({
            ...element,
            data: {
                ...node,
                ...updates
            }
        });
    };

    const updateStyle = (key: string, value: string) => {
        updateNode({
            style: {
                ...node.style,
                [key]: value
            }
        });
    };

    // Check if hint should be shown using utility function
    const shouldShowHint = shouldShowIconShapeHint(
        !!node.icon,
        effectiveShape,
        isStructuredDiagram
    );

    return (
        <div className="space-y-4">
            {/* Contextual Hint for Icon Enhancement */}
            {shouldShowHint && (
                <IconShapeHint onApply={() => updateNode({ shape: 'image' })} />
            )}


            {(effectiveShape || isSequenceDiagram) && (
                <div className="space-y-2">
                    <label htmlFor="node-shape" className="text-xs font-medium block">
                        Shape
                    </label>
                    <Select
                        value={effectiveShape || 'rectangle'}
                        onValueChange={(value) => updateNode({ shape: value })}
                        // Disable shape editing for structured diagrams, class diagrams, and ER diagrams
                        disabled={Boolean(isStructuredDiagram) || diagramType === 'class' || diagramType === 'erd'}
                    >
                        <SelectTrigger id="node-shape" className="text-sm">
                            <SelectValue placeholder="Select shape" />
                        </SelectTrigger>
                        <SelectContent className="max-h-[300px]">
                            {D2_SHAPES.map((shape) => (
                                <SelectItem key={shape} value={shape}>
                                    <ShapeSelectItem shape={shape} hasIcon={!!node.icon} />
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )}

            <FormField
                id="node-label"
                label="Label"
                value={node.label || ''}
                onChange={(value) => updateNode({ label: value, labelExplicit: true })}
                placeholder="Optional label text"
                // Allow editing label for class/uml diagrams even when diagram is structured
                disabled={isStructuredDiagram && diagramType !== 'class'}
            />

            <Separator />

            <StyleSection>
                <ColorPickerField
                    id="style-fill"
                    label={diagramIsClass ? 'Heading Color' : 'Fill Color'}
                    value={displayStyle.fill || ''}
                    onChange={(value) => updateStyle('fill', value)}
                    placeholder={diagramIsClass ? DEFAULT_STYLES.fontColor : DEFAULT_STYLES.fill}
                />

                <ColorPickerField
                    id="style-stroke"
                    label={diagramIsClass ? 'Body Color' : 'Stroke Color'}
                    value={displayStyle.stroke || ''}
                    onChange={(value) => updateStyle('stroke', value)}
                    placeholder={diagramIsClass ? DEFAULT_STYLES.fill : DEFAULT_STYLES.stroke}
                />

                <SimpleInputField
                    id="style-stroke-width"
                    label={diagramIsClass ? 'Stroke Width' : 'Stroke Width'}
                    type="number"
                    value={String(style['stroke-width'] ?? DEFAULT_STYLES.strokeWidth)}
                    onChange={(value) => updateStyle('stroke-width', value)}
                    placeholder={String(DEFAULT_STYLES.strokeWidth)}
                    // enable stroke width for class/uml diagrams
                    disabled={isStructuredDiagram && diagramType !== 'class'}
                />
            </StyleSection>


        </div>
    );
}
