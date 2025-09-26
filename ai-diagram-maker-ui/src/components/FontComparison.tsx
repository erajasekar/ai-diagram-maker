"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Toggle } from "@/components/ui/toggle";

type FontOption = "inter" | "geist" | "noto";

export const FontComparison = () => {
  const [currentFont, setCurrentFont] = useState<FontOption>("geist");

  const fontStyles = {
    inter: {
      fontFamily: "Inter, system-ui, -apple-system, sans-serif",
    },
    geist: {
      fontFamily: "var(--font-geist-sans), Inter, system-ui, -apple-system, sans-serif",
    },
    noto: {
      fontFamily: "var(--font-noto-sans), system-ui, -apple-system, sans-serif",
    },
  };

  const sampleTexts = [
    {
      title: "Headings",
      content: (
        <div className="space-y-2">
          <h1 className="text-4xl font-bold">The Quick Brown Fox</h1>
          <h2 className="text-3xl font-semibold">Jumps Over The Lazy Dog</h2>
          <h3 className="text-2xl font-medium">ABCDEFGHIJKLMNOPQRSTUVWXYZ</h3>
          <h4 className="text-xl font-normal">abcdefghijklmnopqrstuvwxyz</h4>
        </div>
      ),
    },
    {
      title: "Body Text",
      content: (
        <div className="space-y-3">
          <p className="text-lg leading-relaxed">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor 
            incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis 
            nostrud exercitation ullamco laboris.
          </p>
          <p className="text-base leading-normal">
            The quick brown fox jumps over the lazy dog. This sentence contains every 
            letter of the alphabet and is commonly used for testing fonts. Notice how 
            different fonts render these characters.
          </p>
          <p className="text-sm text-muted-foreground">
            Small text and captions are important for UI elements. This shows how the 
            font performs at smaller sizes and with reduced opacity.
          </p>
        </div>
      ),
    },
    {
      title: "Code & Numbers",
      content: (
        <div className="space-y-3">
          <div className="bg-muted p-3 rounded-md">
            <code className="text-sm font-mono">
              {`const example = "Hello World";
const numbers = [1, 2, 3, 4, 5];
const result = numbers.reduce((a, b) => a + b, 0);`}
            </code>
          </div>
          <div className="text-2xl font-mono">
            0123456789 $1,234.56 99.9%
          </div>
        </div>
      ),
    },
    {
      title: "UI Elements",
      content: (
        <div className="space-y-3">
          <div className="flex gap-2 flex-wrap">
            <Button size="sm">Small Button</Button>
            <Button>Default Button</Button>
            <Button size="lg">Large Button</Button>
          </div>
          <div className="space-y-2">
            <div className="text-sm font-medium">Form Labels</div>
            <div className="text-xs text-muted-foreground">Helper text and descriptions</div>
            <div className="text-xs font-mono bg-muted px-2 py-1 rounded">Status: Active</div>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Font Comparison Tool</h1>
        <p className="text-muted-foreground">
          Toggle between different fonts to compare their appearance and find the perfect match for your app
        </p>
      </div>

      {/* Font Toggle */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Current Font: {currentFont === "inter" ? "Inter" : 
                                 currentFont === "geist" ? "Geist Sans" :
                                 "Noto Sans"}</span>
            <div className="flex gap-2 flex-wrap">
              <Toggle
                pressed={currentFont === "inter"}
                onPressedChange={() => setCurrentFont("inter")}
                className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                Inter
              </Toggle>
              <Toggle
                pressed={currentFont === "geist"}
                onPressedChange={() => setCurrentFont("geist")}
                className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                Geist
              </Toggle>
              <Toggle
                pressed={currentFont === "noto"}
                onPressedChange={() => setCurrentFont("noto")}
                className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                Noto
              </Toggle>
            </div>
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Sample Content */}
      <div style={fontStyles[currentFont]} className="space-y-6">
        {sampleTexts.map((section, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="text-lg">{section.title}</CardTitle>
            </CardHeader>
            <CardContent>{section.content}</CardContent>
          </Card>
        ))}
      </div>

      {/* Font Info */}
      <Card>
        <CardHeader>
          <CardTitle>Font Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">Inter</h4>
              <p className="text-sm text-muted-foreground">
                A typeface specially designed for user interfaces with focus on high legibility 
                of small-to-medium sized text on computer screens. Created by Rasmus Andersson.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Geist Sans</h4>
              <p className="text-sm text-muted-foreground">
                A modern, geometric sans-serif typeface designed by Vercel. Optimized for 
                digital interfaces with excellent readability and a contemporary feel.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Noto Sans</h4>
              <p className="text-sm text-muted-foreground">
                Part of Google&apos;s Noto font family, designed to support all languages with 
                a consistent, harmonious look across different scripts.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
