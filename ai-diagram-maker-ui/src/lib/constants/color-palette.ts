/**
 * Default color palettes for the color picker
 */

export const DEFAULT_COLOR_PALETTE = {
  // Primary colors
  primary: [
    '#FF6B6B', // Red
    '#4ECDC4', // Cyan
    '#45B7D1', // Blue
    '#FFA07A', // Light Salmon
    '#98D8C8', // Mint
    '#F7DC6F', // Yellow
    '#BB8FCE', // Purple
    '#85C1E2', // Sky Blue
  ],
  
  // Grayscale
  grayscale: [
    '#2C3E50', // Dark Gray
    '#34495E', // Darker Gray
    '#7F8C8D', // Medium Gray
    '#95A5A6', // Light Gray
    '#BDC3C7', // Lighter Gray
    '#ECF0F1', // Very Light Gray
    '#FFFFFF', // White
    '#000000', // Black
  ],
  
  // Pastels
  pastels: [
    '#FFE5E5', // Light Pink
    '#E5F3FF', // Light Blue
    '#E5FFE5', // Light Green
    '#FFF5E5', // Light Orange
    '#F5E5FF', // Light Purple
    '#FFFFE5', // Light Yellow
    '#E5FFFF', // Light Cyan
    '#FFE5F5', // Light Magenta
  ],
} as const;

export const ALL_COLORS = [
  ...DEFAULT_COLOR_PALETTE.primary,
  ...DEFAULT_COLOR_PALETTE.grayscale,
  ...DEFAULT_COLOR_PALETTE.pastels,
];
