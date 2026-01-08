"use client";

import { Button } from '@/components/ui/button';
import type { FontIconProps } from '@/types/font-size';

export function FontIcon({ onClick, Icon, title = 'Font Size', size = 20 }: FontIconProps) {
    const px = `${size}px`;

    return (
        <Button onClick={onClick} variant="outline" size="icon" className="h-9 w-9" title={title}>
            <Icon style={{ width: px, height: px }} />
        </Button>
    );
}
