/**
 * D2 Widget Panel Footer Component
 */

"use client";

import { Button } from '@/components/ui/button';

interface D2WidgetPanelFooterProps {
    hasChanges: boolean;
    onSave: () => void;
}

export function D2WidgetPanelFooter({ hasChanges, onSave }: D2WidgetPanelFooterProps) {
    return (
        <div className="px-4 py-3 border-t border-border flex items-center justify-end gap-2">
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
    );
}
