
"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import type { D2Node } from '@/lib/d2-parser/types';
import type { NestedChildEditorProps } from '../../types/editor-types';
import { DEFAULT_STYLES } from '../style-defaults';
import { ColorPickerField, StyleSection, SimpleInputField } from './FormFields';

export function NestedChildEditor({
  child,
  childIndex,
  parentNodeId,
  isER,
  onUpdate,
  onStyleUpdate
}: NestedChildEditorProps) {
  const childId = child.id || `${parentNodeId}.child.${childIndex}`;
  const childStyle = child.style || {};
  const defaultStyle = {
    fill: childStyle.fill || DEFAULT_STYLES.fill,
    stroke: childStyle.stroke || DEFAULT_STYLES.stroke,
    'stroke-width': (childStyle['stroke-width'] ?? DEFAULT_STYLES.strokeWidth)
  };

  return (
    <div className="space-y-3 border rounded p-2">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-medium">Child {childIndex + 1} — {childId}</h4>
      </div>
      <StyleSection>
        <SimpleInputField
          id={`child-${childIndex}-label`}
          label={`Label for ${childId}`}
          type="text"
          value={child.label || childId}
          onChange={(value) => {
            if (isER) {
              // For ER tables, treat this input as the actual field identifier/name
              onUpdate(childIndex, { id: value, label: value, labelExplicit: true });
            } else {
              onUpdate(childIndex, { label: value, labelExplicit: true });
            }
          }}
          placeholder={childId}
          disabled={false}
        />

        {!isER && (
          <>
            <div className="space-y-2">
              <label htmlFor={`child-${childIndex}-shape`} className="text-xs font-medium block">
                Inner Shape
              </label>
              <Select
                value={(child.shape as string) || 'rectangle'}
                onValueChange={(value: string) => {
                  onUpdate(childIndex, { shape: value });
                }}
              >
                <SelectTrigger id={`child-${childIndex}-shape`} className="text-sm">
                  <SelectValue placeholder="Select shape" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {D2_SHAPES.map((shape: string) => (
                    <SelectItem key={shape} value={shape} className="flex items-center gap-2">
                      <img
                        src={`/shapes/${shape}.svg`}
                        alt={shape}
                        className="w-6 h-6 object-contain bg-white rounded border border-gray-200"
                        onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                          e.currentTarget.classList.add('hidden');
                        }}
                      />
                      <span>{shape}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <ColorPickerField
              id={`inner-fill-${childIndex}`}
              label={`Inner Fill Color ${childIndex + 1}`}
              value={defaultStyle.fill}
              onChange={(value) => onStyleUpdate(childIndex, 'fill', value)}
              placeholder={DEFAULT_STYLES.fill}
            />

            <ColorPickerField
              id={`inner-stroke-${childIndex}`}
              label={`Inner Stroke Color ${childIndex + 1}`}
              value={defaultStyle.stroke}
              onChange={(value) => onStyleUpdate(childIndex, 'stroke', value)}
              placeholder={DEFAULT_STYLES.stroke}
            />

            <SimpleInputField
              id={`inner-stroke-width-${childIndex}`}
              label="Inner Stroke Width"
              type="number"
              value={String(defaultStyle['stroke-width'])}
              onChange={(value) => onStyleUpdate(childIndex, 'stroke-width', value)}
              placeholder={String(DEFAULT_STYLES.strokeWidth)}
              disabled={false}
            />
          </>
        )}
      </StyleSection>
    </div>
  );
}
