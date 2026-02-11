/**
 * Reusable Icon Shape Enhancement Hint Component
 * Shows contextual hint for nodes with icons that could benefit from shape: image
 */

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Sparkles } from 'lucide-react';

interface IconShapeHintProps {
    onApply: () => void;
}

export function IconShapeHint({ onApply }: IconShapeHintProps) {
    return (
        <Alert className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
            <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <AlertTitle className="text-sm font-medium text-blue-900 dark:text-blue-100">
                Icon Enhancement Tip
            </AlertTitle>
            <AlertDescription className="text-sm text-blue-800 dark:text-blue-200 flex items-center justify-between">
                <span>
                    Try changing shape to <strong>&quot;image&quot;</strong> to display this icon without a container for a cleaner look.
                </span>
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 ml-2 text-blue-600 hover:text-blue-700 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-900 flex-shrink-0"
                    onClick={onApply}
                >
                    Apply Now
                </Button>
            </AlertDescription>
        </Alert>
    );
}
