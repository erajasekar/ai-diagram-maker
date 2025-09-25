"use client";

import { ColorPalette } from '@/components/utilities/ColorPalette';

export default function ColorUtilitiesPage() {
  const colorGroups = [
    {
      name: 'Primary',
      description: 'Main brand color with full scale',
      colors: [
        { name: 'primary-50', class: 'bg-primary-50', textClass: 'text-primary-50' },
        { name: 'primary-100', class: 'bg-primary-100', textClass: 'text-primary-100' },
        { name: 'primary-200', class: 'bg-primary-200', textClass: 'text-primary-200' },
        { name: 'primary-300', class: 'bg-primary-300', textClass: 'text-primary-300' },
        { name: 'primary-400', class: 'bg-primary-400', textClass: 'text-primary-400' },
        { name: 'primary-500', class: 'bg-primary-500', textClass: 'text-primary-500' },
        { name: 'primary-600', class: 'bg-primary-600', textClass: 'text-primary-600' },
        { name: 'primary-700', class: 'bg-primary-700', textClass: 'text-primary-700' },
        { name: 'primary-800', class: 'bg-primary-800', textClass: 'text-primary-800' },
        { name: 'primary-900', class: 'bg-primary-900', textClass: 'text-primary-900' },
        { name: 'primary-950', class: 'bg-primary-950', textClass: 'text-primary-950' },
      ]
    },
    {
      name: 'Secondary',
      description: 'Secondary brand color with full scale',
      colors: [
        { name: 'secondary-50', class: 'bg-secondary-50', textClass: 'text-secondary-50' },
        { name: 'secondary-100', class: 'bg-secondary-100', textClass: 'text-secondary-100' },
        { name: 'secondary-200', class: 'bg-secondary-200', textClass: 'text-secondary-200' },
        { name: 'secondary-300', class: 'bg-secondary-300', textClass: 'text-secondary-300' },
        { name: 'secondary-400', class: 'bg-secondary-400', textClass: 'text-secondary-400' },
        { name: 'secondary-500', class: 'bg-secondary-500', textClass: 'text-secondary-500' },
        { name: 'secondary-600', class: 'bg-secondary-600', textClass: 'text-secondary-600' },
        { name: 'secondary-700', class: 'bg-secondary-700', textClass: 'text-secondary-700' },
        { name: 'secondary-800', class: 'bg-secondary-800', textClass: 'text-secondary-800' },
        { name: 'secondary-900', class: 'bg-secondary-900', textClass: 'text-secondary-900' },
        { name: 'secondary-950', class: 'bg-secondary-950', textClass: 'text-secondary-950' },
        { name: 'secondary-foreground', class: 'bg-secondary-foreground', textClass: 'text-secondary-foreground' },
      ]
    },
    {
      name: 'Accent',
      description: 'Accent color for highlights',
      colors: [
        { name: 'accent', class: 'bg-accent', textClass: 'text-accent' },
        { name: 'accent-foreground', class: 'bg-accent-foreground', textClass: 'text-accent-foreground' },
      ]
    },
    {
      name: 'Destructive',
      description: 'Error and danger states',
      colors: [
        { name: 'destructive', class: 'bg-destructive', textClass: 'text-destructive' },
        { name: 'destructive-foreground', class: 'bg-destructive-foreground', textClass: 'text-destructive-foreground' },
      ]
    },
    {
      name: 'Neutral',
      description: 'Background and text colors',
      colors: [
        { name: 'background', class: 'bg-background', textClass: 'text-background' },
        { name: 'foreground', class: 'bg-foreground', textClass: 'text-foreground' },
        { name: 'card', class: 'bg-card', textClass: 'text-card' },
        { name: 'card-foreground', class: 'bg-card-foreground', textClass: 'text-card-foreground' },
        { name: 'muted', class: 'bg-muted', textClass: 'text-muted' },
        { name: 'muted-foreground', class: 'bg-muted-foreground', textClass: 'text-muted-foreground' },
      ]
    },
    {
      name: 'UI Elements',
      description: 'Borders, inputs, and interactive elements',
      colors: [
        { name: 'border', class: 'bg-border', textClass: 'text-border' },
        { name: 'input', class: 'bg-input', textClass: 'text-input' },
        { name: 'ring', class: 'bg-ring', textClass: 'text-ring' },
      ]
    },
    {
      name: 'Sidebar',
      description: 'Sidebar-specific colors',
      colors: [
        { name: 'sidebar', class: 'bg-sidebar', textClass: 'text-sidebar' },
        { name: 'sidebar-foreground', class: 'bg-sidebar-foreground', textClass: 'text-sidebar-foreground' },
        { name: 'sidebar-primary', class: 'bg-sidebar-primary', textClass: 'text-sidebar-primary' },
        { name: 'sidebar-primary-foreground', class: 'bg-sidebar-primary-foreground', textClass: 'text-sidebar-primary-foreground' },
        { name: 'sidebar-accent', class: 'bg-sidebar-accent', textClass: 'text-sidebar-accent' },
        { name: 'sidebar-accent-foreground', class: 'bg-sidebar-accent-foreground', textClass: 'text-sidebar-accent-foreground' },
        { name: 'sidebar-border', class: 'bg-sidebar-border', textClass: 'text-sidebar-border' },
        { name: 'sidebar-ring', class: 'bg-sidebar-ring', textClass: 'text-sidebar-ring' },
      ]
    },
    {
      name: 'Charts',
      description: 'Data visualization colors',
      colors: [
        { name: 'chart-1', class: 'bg-chart-1', textClass: 'text-chart-1' },
        { name: 'chart-2', class: 'bg-chart-2', textClass: 'text-chart-2' },
        { name: 'chart-3', class: 'bg-chart-3', textClass: 'text-chart-3' },
        { name: 'chart-4', class: 'bg-chart-4', textClass: 'text-chart-4' },
        { name: 'chart-5', class: 'bg-chart-5', textClass: 'text-chart-5' },
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4">Color Utilities</h1>
          <p className="text-lg text-muted-foreground">
            Visual reference for all available colors in your design system
          </p>
        </div>

        <div className="space-y-12">
          {colorGroups.map((group) => (
            <ColorPalette
              key={group.name}
              name={group.name}
              description={group.description}
              colors={group.colors}
            />
          ))}
        </div>

        <div className="mt-16 p-6 bg-card rounded-lg border">
          <h2 className="text-2xl font-semibold text-foreground mb-4">Usage Examples</h2>
          <div className="space-y-4 text-sm text-muted-foreground">
            <div>
              <code className="bg-muted px-2 py-1 rounded">bg-primary-500</code> - Background color
            </div>
            <div>
              <code className="bg-muted px-2 py-1 rounded">text-primary-700</code> - Text color
            </div>
            <div>
              <code className="bg-muted px-2 py-1 rounded">border-primary-300</code> - Border color
            </div>
            <div>
              <code className="bg-muted px-2 py-1 rounded">hover:bg-primary-600</code> - Hover state
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
