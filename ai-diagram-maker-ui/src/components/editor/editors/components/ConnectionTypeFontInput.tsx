"use client";

import { SimpleInputField } from './FormFields';
import { ArrowRight, ArrowLeft, ArrowLeftRight, Minus } from 'lucide-react';

interface ConnectionTypeFontInputProps {
    type: 'forward' | 'backward' | 'undirected' | 'bidirectional';
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

const CONNECTION_ICONS = {
    forward: ArrowRight,
    backward: ArrowLeft,
    undirected: Minus,
    bidirectional: ArrowLeftRight,
} as const;

export function ConnectionTypeFontInput({
    type,
    value,
    onChange,
    placeholder = "14"
}: ConnectionTypeFontInputProps) {
    const Icon = CONNECTION_ICONS[type];

    return (
        <div className="flex items-start gap-3 mt-2">
            <div className="flex items-center justify-center w-9 h-9 rounded border border-border bg-white">
                <Icon className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="flex-1">
                <SimpleInputField
                    id={`${type}-font-size`}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    type="number"
                />
            </div>
        </div>
    );
}
