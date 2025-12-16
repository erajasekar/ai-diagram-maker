import { Button } from '@/components/ui/button';
import { Eye, Pencil } from 'lucide-react';
import type { ViewEditToggleProps } from './types';

const TOGGLE_CONTAINER_CLASSES = "flex items-center gap-0.5 bg-muted/50 rounded-lg p-0.5 border border-border";
const INACTIVE_BUTTON_CLASSES = "text-muted-foreground hover:text-foreground hover:bg-background/50";

export const ViewEditToggle = ({ viewMode, onViewModeChange, size = 'desktop' }: ViewEditToggleProps) => {
    const isViewMode = viewMode === 'chat';
    const isEditMode = viewMode === 'code';
    const isMobile = size === 'mobile';

    const buttonHeight = isMobile ? 'h-7' : 'h-8';
    const buttonPadding = 'px-3';
    const textSize = isMobile ? 'text-xs' : 'text-sm';
    const iconSize = isMobile ? 'w-3 h-3' : 'w-3.5 h-3.5';

    return (
        <div className={TOGGLE_CONTAINER_CLASSES}>
            <Button
                onClick={() => onViewModeChange('chat')}
                variant={isViewMode ? "default" : "ghost"}
                size="sm"
                className={`${buttonHeight} ${buttonPadding} ${textSize} font-medium transition-all ${isViewMode ? '' : INACTIVE_BUTTON_CLASSES
                    }`}
            >
                <Eye className={`${iconSize} mr-1.5`} />
                View
            </Button>
            <Button
                onClick={() => onViewModeChange('code')}
                variant={isEditMode ? "default" : "ghost"}
                size="sm"
                className={`${buttonHeight} ${buttonPadding} ${textSize} font-medium transition-all ${isEditMode ? '' : INACTIVE_BUTTON_CLASSES
                    }`}
            >
                <Pencil className={`${iconSize} mr-1.5`} />
                Edit
            </Button>
        </div>
    );
};
