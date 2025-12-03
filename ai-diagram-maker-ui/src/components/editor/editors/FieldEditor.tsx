/**
 * Field Editor - Edit D2 table fields
 */

"use client";

import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { D2Element, D2Field } from '@/lib/d2-parser/types';
import { D2_CONSTRAINTS } from '@/lib/d2-parser/constants';

interface FieldEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
}

export function FieldEditor({ element, onChange }: FieldEditorProps) {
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
            {/* Field Name */}
            <div className="space-y-2">
                <Label htmlFor="field-name" className="text-xs font-medium">
                    Field Name
                </Label>
                <Input
                    id="field-name"
                    value={field.name}
                    onChange={(e) => updateField({ name: e.target.value })}
                    className="text-sm"
                />
            </div>

            {/* Field Type */}
            <div className="space-y-2">
                <Label htmlFor="field-type" className="text-xs font-medium">
                    Type
                </Label>
                <Input
                    id="field-type"
                    value={field.type || ''}
                    onChange={(e) => updateField({ type: e.target.value })}
                    placeholder="e.g., int, varchar(50), text"
                    className="text-sm"
                />
            </div>

            {/* Constraint */}
            <div className="space-y-2">
                <Label htmlFor="field-constraint" className="text-xs font-medium">
                    Constraint
                </Label>
                <Select
                    value={field.constraint || 'none'}
                    onValueChange={(value) => updateField({ constraint: value === 'none' ? undefined : value })}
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

            {/* Style Properties */}
            <div className="space-y-2">
                <Label className="text-xs font-medium">Style</Label>
                <div className="text-xs text-muted-foreground">
                    Field-level styles are applied to the field itself.
                </div>
            </div>
        </div>
    );
}
