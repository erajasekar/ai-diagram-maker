"use client";

import { Button } from '@/components/ui/button';
import type { ComponentType } from 'react';

interface FontIconProps {
    onClick?: () => void;
    Icon: ComponentType<any>;
    title?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function FontIcon({ onClick, Icon, title = 'Font Size', size = 'md' }: FontIconProps) {
    const sizeClass = (() => {
        switch (size) {
            case 'sm':
                return 'w-4 h-4';
            case 'md':
                return 'w-5 h-5';
            case 'lg':
                return 'w-6 h-6';
            case 'xl':
                return 'w-7 h-7';
            default:
                return 'w-5 h-5';
        }
    })();

    return (
        <Button onClick={onClick} variant="outline" size="icon" className="h-10 w-10" title={title}>
            <Icon className={sizeClass} />
        </Button>
    );
}
