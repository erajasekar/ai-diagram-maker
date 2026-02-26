import { useEffect, useRef, useCallback } from 'react';

/**
 * Custom debounce hook that delays function execution
 * @param callback Function to debounce
 * @param delay Delay in milliseconds  
 * @returns Debounced function
 */
export function useDebouncedCallback<T extends (...args: any[]) => any>(
    callback: T,
    delay: number
): ((...args: Parameters<T>) => void) & { flush: () => void } {
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const callbackRef = useRef(callback);
    const pendingArgsRef = useRef<Parameters<T> | null>(null);

    // Keep callback ref updated
    useEffect(() => {
        callbackRef.current = callback;
    }, [callback]);

    const flush = useCallback(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
            if (pendingArgsRef.current) {
                callbackRef.current(...pendingArgsRef.current);
                pendingArgsRef.current = null;
            }
        }
    }, []);

    // On unmount, flush any pending call so edits are not lost
    useEffect(() => {
        return () => flush();
    }, [flush]);

    const debouncedFn = useCallback(
        (...args: Parameters<T>) => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
            pendingArgsRef.current = args;
            timeoutRef.current = setTimeout(() => {
                timeoutRef.current = null;
                pendingArgsRef.current = null;
                callbackRef.current(...args);
            }, delay);
        },
        [delay]
    );

    return Object.assign(debouncedFn, { flush });
}
