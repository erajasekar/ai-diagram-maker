/**
 * D2 Widget Panel Footer Component
 */

"use client";

import { Button } from '@/components/ui/button';
import { Info } from 'lucide-react';

interface D2WidgetPanelFooterProps {
    hasChanges: boolean;
    onSave: () => void;
    isStructuredDiagram?: boolean;
    isSequenceDiagram?: boolean;
}

export function D2WidgetPanelFooter({ hasChanges, onSave, isStructuredDiagram = false }: D2WidgetPanelFooterProps) {
    return (
        <div className="px-4 py-3 border-t border-border">
            {isStructuredDiagram && (
                <div className="mb-3 p-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-md flex gap-2">
                    <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                        For ERD and UML diagrams, only color properties can be edited through the widget panel.
                    </p>
                </div>
            )}
            <div className="flex items-center justify-end gap-2">
                <Button
                    variant={hasChanges ? "default" : "secondary"}
                    size="sm"
                    disabled={!hasChanges}
                    onClick={onSave}
                    className="text-xs"
                >
                    Save Changes
                </Button>
            </div>
        </div>
    );
}
