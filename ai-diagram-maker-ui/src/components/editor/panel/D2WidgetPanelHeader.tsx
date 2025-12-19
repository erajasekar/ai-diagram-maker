"use client";

import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { D2WidgetPanelHeaderProps } from '../types/panel-types';
import { ELEMENT_TYPE_LABELS } from '../editors/constants';

// element type labels are defined in editor constants

export function D2WidgetPanelHeader({ element, onClose }: D2WidgetPanelHeaderProps) {
    return (
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-sm">
                {ELEMENT_TYPE_LABELS[element.type] || 'Edit Element'}
            </h3>
            <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={onClose}
            >
                <X className="h-4 w-4" />
            </Button>
        </div>
    );
}
