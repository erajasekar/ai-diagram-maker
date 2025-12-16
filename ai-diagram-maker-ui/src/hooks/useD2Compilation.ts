/**
 * Hook for D2 code compilation functionality
 * Handles SVG compilation and error management
 */

import { useState, useCallback, useRef } from 'react';
import { compileD2ClientSide, compileD2ClientSideDebounced, type D2CompilationResult } from '@/lib/d2-client-compiler';

interface UseD2CompilationProps {
    onDiagramCompiled?: () => void;
    onAppendMessage?: (message: { role: "user"; content: string }) => Promise<void>;
}

interface UseD2CompilationReturn {
    compiledSvg: string;
    compilationError: string;
    isErrorFromLLM: boolean;
    isAutoFixingError: boolean;
    setCompiledSvg: (svg: string) => void;
    setCompilationError: (error: string) => void;
    setIsAutoFixingError: (isFixing: boolean) => void;
    compileD2Code: (d2Code: string, isFromLLM?: boolean) => Promise<string | null>;
    renderD2WithTerrastruct: (d2Code: string) => Promise<void>;
}

export const useD2Compilation = ({
    onDiagramCompiled,
    onAppendMessage
}: UseD2CompilationProps): UseD2CompilationReturn => {
    const [compiledSvg, setCompiledSvg] = useState<string>("");
    const [compilationError, setCompilationError] = useState<string>("");
    const [isErrorFromLLM, setIsErrorFromLLM] = useState<boolean>(false);
    const [isAutoFixingError, setIsAutoFixingError] = useState<boolean>(false);

    const retryCountRef = useRef<number>(0);

    // Function to render D2 code using client-side terrastruct/d2 (optimized for streaming)
    const renderD2WithTerrastruct = useCallback(async (d2Code: string) => {
        try {
            // Use debounced compilation for streaming to avoid excessive concurrent requests
            const result: D2CompilationResult = await compileD2ClientSideDebounced(d2Code, 300);

            if (result.svg) {
                setCompiledSvg(result.svg);
                setCompilationError("");
                setIsAutoFixingError(false);
                setIsErrorFromLLM(false);
            } else if (result.error !== "Compilation cancelled") {
                setCompilationError(result.error || "Unknown compilation error");
            }
        } catch (error) {
            console.error("Failed to render D2 with client-side terrastruct:", error);
        }
    }, []);

    const compileD2Code = useCallback(async (d2Code: string, isFromLLM: boolean = false): Promise<string | null> => {
        if (!d2Code.trim()) return null;

        setCompilationError("");

        try {
            // Use regular compilation (not debounced) for explicit compile requests
            const result: D2CompilationResult = await compileD2ClientSide(d2Code, isFromLLM);

            if (result.svg) {
                setCompiledSvg(result.svg);
                setCompilationError("");
                setIsAutoFixingError(false);
                setIsErrorFromLLM(isFromLLM);
                retryCountRef.current = 0;

                // Call onDiagramCompiled callback when diagram is successfully compiled
                if (onDiagramCompiled) {
                    onDiagramCompiled();
                }

                return null; // No error
            } else if (result.error === "Compilation cancelled") {
                // Ignore cancellations (they happen during rapid streaming updates)
                return null;
            } else {
                // Compilation failed
                const errorMessage = result.error || "Unknown compilation error";
                setCompilationError(errorMessage);
                setIsErrorFromLLM(isFromLLM);

                // Call onDiagramCompiled callback even on error to switch to canvas view
                if (onDiagramCompiled) {
                    onDiagramCompiled();
                }

                // Auto-fix logic for LLM-generated code with errors
                if (isFromLLM && retryCountRef.current < 3) {
                    retryCountRef.current++;
                    setIsAutoFixingError(true);

                    // Send error back to LLM for correction
                    if (onAppendMessage) {
                        const autoFixPrompt = `The D2 code you generated has a compilation error. Please fix it and regenerate the diagram.\n\nError: ${errorMessage}\n\nOriginal D2 Code:\n\`\`\`d2\n${d2Code}\n\`\`\``;

                        await onAppendMessage({
                            role: "user",
                            content: autoFixPrompt
                        });
                    }

                    setIsAutoFixingError(false);
                    return errorMessage;
                }

                return errorMessage;
            }
        } catch (error) {
            const errorMessage = "Failed to compile D2 code on client side";
            setCompilationError(errorMessage);
            setIsAutoFixingError(false);
            setIsErrorFromLLM(false);
            console.error("Client-side compilation error:", error);

            // Call onDiagramCompiled callback even on error to switch to canvas view
            if (onDiagramCompiled) {
                onDiagramCompiled();
            }

            // Return the error so it can be saved with the revision
            return errorMessage;
        }
    }, [onAppendMessage, onDiagramCompiled]);

    return {
        compiledSvg,
        compilationError,
        isErrorFromLLM,
        isAutoFixingError,
        setCompiledSvg,
        setCompilationError,
        setIsAutoFixingError,
        compileD2Code,
        renderD2WithTerrastruct
    };
};
