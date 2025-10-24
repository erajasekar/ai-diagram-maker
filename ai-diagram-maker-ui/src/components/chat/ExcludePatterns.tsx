"use client";

import { useState } from "react";
import { X, Plus, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface ExcludePatternsProps {
  patterns: string[];
  onPatternsChange: (patterns: string[]) => void;
  className?: string;
}

const COMMON_PATTERNS = [
  "node_modules/**",
  "*.test.js",
  "*.test.ts",
  "*.spec.js",
  "*.spec.ts",
  "dist/**",
  "build/**",
  ".git/**",
  "*.min.js",
  "*.map",
];

export function ExcludePatterns({
  patterns,
  onPatternsChange,
  className,
}: ExcludePatternsProps) {
  const [inputValue, setInputValue] = useState("");

  const handleAddPattern = () => {
    const trimmed = inputValue.trim();
    if (trimmed && !patterns.includes(trimmed)) {
      onPatternsChange([...patterns, trimmed]);
      setInputValue("");
    }
  };

  const handleRemovePattern = (pattern: string) => {
    onPatternsChange(patterns.filter((p) => p !== pattern));
  };

  const handleAddCommonPattern = (pattern: string) => {
    if (!patterns.includes(pattern)) {
      onPatternsChange([...patterns, pattern]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddPattern();
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="space-y-1">
        <Label className="text-sm font-medium">Exclude Patterns</Label>
        <p className="text-xs text-muted-foreground">
          Add glob patterns to exclude files from analysis (e.g., *.test.js, node_modules/**)
        </p>
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <Input
          placeholder="e.g., *.test.js or dist/**"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1"
        />
        <Button
          type="button"
          size="sm"
          onClick={handleAddPattern}
          disabled={!inputValue.trim()}
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {/* Common Patterns */}
      {patterns.length === 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Common patterns:
          </p>
          <div className="flex flex-wrap gap-2">
            {COMMON_PATTERNS.map((pattern) => (
              <button
                key={pattern}
                onClick={() => handleAddCommonPattern(pattern)}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md border border-border bg-card hover:bg-accent/50 transition-colors"
              >
                <Plus className="w-3 h-3" />
                {pattern}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Current Patterns */}
      {patterns.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Active patterns ({patterns.length}):
          </p>
          <div className="flex flex-wrap gap-2">
            {patterns.map((pattern) => (
              <div
                key={pattern}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md border border-border bg-accent/30"
              >
                <span className="font-mono">{pattern}</span>
                <button
                  onClick={() => handleRemovePattern(pattern)}
                  className="ml-1 hover:text-destructive transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info */}
      <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border">
        <AlertCircle className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
        <div className="text-xs text-muted-foreground space-y-1">
          <p>
            <strong>Glob patterns:</strong> Use * for any characters, ** for any
            directories
          </p>
          <p>
            <strong>Examples:</strong> *.test.js (all test files), src/**/*.spec.ts
            (all spec files in src)
          </p>
        </div>
      </div>
    </div>
  );
}
