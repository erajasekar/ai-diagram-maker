/**
 * Reusable Shape Select Item Component
 * Renders a shape option with optional icon recommendation badge
 */

import { Badge } from '@/components/ui/badge';
import { SelectItem } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface ShapeSelectItemProps {
    shape: string;
    hasIcon: boolean;
}

export function ShapeSelectItem({ shape, hasIcon }: ShapeSelectItemProps) {
    const isImageShapeWithIcon = shape === 'image' && hasIcon;

    return (
        <SelectItem 
            key={shape} 
            value={shape} 
            className={cn(
                "flex items-center gap-2",
                isImageShapeWithIcon && "bg-blue-50 dark:bg-blue-950 border-l-2 border-blue-500"
            )}
        >
            <Image
                src={`/shapes/${shape}.svg`}
                alt={shape}
                width={24}
                height={24}
                className="w-6 h-6 object-contain bg-white rounded border border-gray-200 flex-shrink-0"
            />
            <div className="flex flex-col items-start flex-1 min-w-0">
                <div className="flex items-center gap-2 w-full">
                    <span className="text-sm">{shape}</span>
                    {isImageShapeWithIcon && (
                        <Badge
                            variant="secondary"
                            className="text-[10px] px-1 py-0 bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 flex-shrink-0"
                        >
                            Recommended for icons
                        </Badge>
                    )}
                </div>
                {isImageShapeWithIcon && (
                    <span className="text-xs text-blue-600 dark:text-blue-400">
                        Display icon without container
                    </span>
                )}
            </div>
        </SelectItem>
    );
}
