/**
 * Utility functions for D2 field operations
 * Business logic separated from UI components for better maintainability
 */

import type { D2Field } from '../types';

/**
 * Creates a new D2 field with default values
 * @param name - The field name
 * @param type - The field type (optional)
 * @returns A new D2Field object
 */
export function createNewField(name: string, type?: string): D2Field {
  return {
    name,
    type: type || '',
    range: { start: { line: 0, column: 0 }, end: { line: 0, column: 0 } },
  };
}

/**
 * Adds a new field to an array of fields
 * @param fields - Existing fields array
 * @param name - Name of the new field
 * @param type - Type of the new field (optional)
 * @returns Updated fields array
 */
export function addFieldToList(fields: D2Field[], name: string, type?: string): D2Field[] {
  if (!name.trim()) {
    return fields;
  }

  const newField = createNewField(name.trim(), type?.trim());
  return [...fields, newField];
}

/**
 * Removes a field from an array by index
 * @param fields - Existing fields array
 * @param index - Index of field to remove
 * @returns Updated fields array
 */
export function removeFieldFromList(fields: D2Field[], index: number): D2Field[] {
  if (index < 0 || index >= fields.length) {
    return fields;
  }

  const updatedFields = [...fields];
  updatedFields.splice(index, 1);
  return updatedFields;
}

/**
 * Updates a field in an array with partial updates
 * @param fields - Existing fields array
 * @param index - Index of field to update
 * @param updates - Partial field updates
 * @returns Updated fields array
 */
export function updateFieldInList(
  fields: D2Field[],
  index: number,
  updates: Partial<D2Field>
): D2Field[] {
  if (index < 0 || index >= fields.length) {
    return fields;
  }

  const updatedFields = [...fields];
  updatedFields[index] = { ...updatedFields[index], ...updates };
  return updatedFields;
}

/**
 * Validates if a field name is acceptable
 * @param name - The field name to validate
 * @returns true if valid, false otherwise
 */
export function isValidFieldName(name: string): boolean {
  return name.trim().length > 0;
}

/**
 * Checks if fields can be modified based on diagram type
 * @param isStructuredDiagram - Whether the diagram is structured (ERD/UML)
 * @returns true if fields are editable, false otherwise
 */
export function areFieldsEditable(isStructuredDiagram: boolean): boolean {
  return !isStructuredDiagram;
}
