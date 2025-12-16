"use client";

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Field } from '@/lib/d2-parser/types';
import type { FieldListProps } from '../../types/editor-types';
import { D2_CONSTRAINTS } from '@/lib/d2-parser/constants';
import {
  addFieldToList,
  removeFieldFromList,
  updateFieldInList,
  isValidFieldName
} from '@/lib/d2-parser/utils/field-operations';

export function FieldList({ fields, onFieldsChange, isStructuredDiagram = false }: FieldListProps) {
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState('');

  const addField = () => {
    if (!isValidFieldName(newFieldName)) return;

    const updatedFields = addFieldToList(fields, newFieldName, newFieldType);
    onFieldsChange(updatedFields);
    setNewFieldName('');
    setNewFieldType('');
  };

  const removeField = (index: number) => {
    const updatedFields = removeFieldFromList(fields, index);
    onFieldsChange(updatedFields);
  };

  const updateField = (index: number, updates: Partial<D2Field>) => {
    const updatedFields = updateFieldInList(fields, index, updates);
    onFieldsChange(updatedFields);
  };

  return (
    <>
      <Separator />
      <div className="space-y-3">
        <Label className="text-xs font-medium">Fields & Methods</Label>

        {/* Existing Fields */}
        <div className="space-y-2">
          {fields?.map((field, index) => (
            <div key={index} className="p-2 border border-border rounded-md space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">{field.name}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => removeField(index)}
                  disabled={isStructuredDiagram}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
              <Input
                value={field.type || ''}
                onChange={(e) => updateField(index, { type: e.target.value })}
                placeholder="Field type"
                className="text-xs"
                disabled={isStructuredDiagram}
              />
              <Select
                value={field.constraint || 'none'}
                onValueChange={(value) =>
                  updateField(index, { constraint: value === 'none' ? undefined : value })
                }
                disabled={isStructuredDiagram}
              >
                <SelectTrigger className="text-xs">
                  <SelectValue placeholder="Constraint" />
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
          ))}
        </div>

        {/* Add New Field */}
        <div className="space-y-2 p-2 border border-dashed border-border rounded-md">
          <Label className="text-xs text-muted-foreground">Add Field</Label>
          <Input
            value={newFieldName}
            onChange={(e) => setNewFieldName(e.target.value)}
            placeholder="Field name"
            className="text-xs"
            disabled={isStructuredDiagram}
          />
          <Input
            value={newFieldType}
            onChange={(e) => setNewFieldType(e.target.value)}
            placeholder="Field type"
            className="text-xs"
            disabled={isStructuredDiagram}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={addField}
            disabled={!newFieldName || isStructuredDiagram}
            className="w-full text-xs"
          >
            <Plus className="h-3 w-3 mr-1" />
            Add Field
          </Button>
        </div>
      </div>
    </>
  );
}
