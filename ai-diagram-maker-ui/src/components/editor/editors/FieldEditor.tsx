/**
 * Field Editor - Edit D2 table fields
 */

"use client";

import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { D2Element, D2Field } from '@/lib/d2-parser/types';
import { D2_CONSTRAINTS } from '@/lib/d2-parser/constants';
import { FormField } from './components/FormFields';

interface FieldEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram: boolean;
}

export function FieldEditor({ element, onChange, isStructuredDiagram }: FieldEditorProps) {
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
                disabled={isStructuredDiagram}
            />

            <FormField
                id="field-type"
                label="Type"
                value={field.type || ''}
                onChange={(value) => updateField({ type: value })}
                placeholder="e.g., int, varchar(50), text"
                disabled={isStructuredDiagram}
            />

            <div className="space-y-2">
                <Label htmlFor="field-constraint" className="text-xs font-medium">
                    Constraint
                </Label>
                <Select
                    value={field.constraint || 'none'}
                    onValueChange={(value) => updateField({ constraint: value === 'none' ? undefined : value })}
                    disabled={isStructuredDiagram}
                >
                    <SelectTrigger id="field-constraint" className="text-sm">
                        <SelectValue placeholder="Select constraint" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {D2_CONSTRAINTS.map((constraint) => (
                            <SelectItem key={constraint} value={constraint}>
                                {constraint}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-2">
                <Label className="text-xs font-medium">Style</Label>
                <div className="text-xs text-muted-foreground">
                    Field-level styles are applied to the field itself.
                </div>
            </div>
        </div>
    );
}
