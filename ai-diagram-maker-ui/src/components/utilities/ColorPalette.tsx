"use client";

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface Color {
  name: string;
  class: string;
  textClass: string;
}

interface ColorPaletteProps {
  name: string;
  description: string;
  colors: Color[];
}

export function ColorPalette({ name, description, colors }: ColorPaletteProps) {
  const [copiedColor, setCopiedColor] = useState<string | null>(null);

  const copyToClipboard = async (colorClass: string) => {
    try {
      await navigator.clipboard.writeText(colorClass);
      setCopiedColor(colorClass);
      setTimeout(() => setCopiedColor(null), 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">{name}</h2>
        <p className="text-muted-foreground">{description}</p>
      </div>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
        {colors.map((color) => (
          <div key={color.name} className="space-y-2">
            <div className="relative group">
              <div
                className={`w-full h-20 rounded-lg border border-border shadow-sm cursor-pointer transition-transform hover:scale-105 ${color.class}`}
                onClick={() => copyToClipboard(color.class)}
                title={`Click to copy: ${color.class}`}
              >
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="bg-black/50 text-white px-2 py-1 rounded text-xs">
                    {copiedColor === color.class ? (
                      <div className="flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        Copied!
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <Copy className="w-3 h-3" />
                        Copy
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="space-y-1">
              <div className="text-xs font-mono text-foreground">{color.name}</div>
              <div className="text-xs text-muted-foreground font-mono">{color.class}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
