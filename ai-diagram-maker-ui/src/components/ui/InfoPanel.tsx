"use client";

import { Info } from 'lucide-react';

interface InfoPanelProps {
    message: string | null | undefined;
    className?: string;
}

export function InfoPanel({ message, className = '' }: InfoPanelProps) {
    if (!message) return null;

    return (
        <div className={`mb-3 p-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-md flex gap-2 ${className}`}>
            <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-700 dark:text-blue-300">{message}</p>
        </div>
    );
}

export default InfoPanel;
