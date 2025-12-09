/**
 * Field Editor - Edit D2 table fields
 */

"use client";

import { Label } from '@/components/ui/label';
import type { D2Element, D2Field } from '@/lib/d2-parser/types';
import { FormField } from './components/FormFields';

interface FieldEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
}
export function FieldEditor({ element, onChange, isStructuredDiagram, isSequenceDiagram, isLayerDiagram }: FieldEditorProps) {
    const field = element.data as D2Field;

    const updateField = (updates: Partial<D2Field>) => {
        onChange({
            ...element,
            data: {
                ...field,
                ...updates
            }
        });
    };

    return (
        <div className="space-y-4">
            <FormField
                id="field-name"
                label="Field Name"
                value={field.name}
                onChange={(value) => updateField({ name: value })}
                disabled={true}
            />

            {field.style && Object.keys(field.style).length > 0 && (
                <div className="space-y-2">
                    <Label className="text-xs font-medium">Style</Label>
                    <div className="text-xs text-muted-foreground">
                        Field-level styles are applied to the field itself.
                    </div>
                </div>
            )}
        </div>
    );
}
