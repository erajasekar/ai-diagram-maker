export interface ColorThemePalette {
  primaryFill: string;
  primaryStroke: string;
  secondaryFill: string;
  secondaryStroke: string;
  successFill: string;
  successStroke: string;
  warningFill: string;
  warningStroke: string;
  errorFill: string;
  errorStroke: string;
  canvasBg: string;
  edgeColor: string;
  borderSubtle: string;
  textPrimary: string;
}

export interface ColorTheme {
  id: string;
  name: string;
  description: string;
  light: ColorThemePalette;
  dark: ColorThemePalette;
}

export const SLATE_BLUE_THEME: ColorTheme = {
  id: 'slate-blue',
  name: 'Slate Blue',
  description: 'Clean, corporate — most popular for technical docs',
  light: {
    primaryFill:    '#DBEAFE',
    primaryStroke:  '#3B82F6',
    secondaryFill:  '#E0F2FE',
    secondaryStroke:'#0EA5E9',
    successFill:    '#F0FDF4',
    successStroke:  '#22C55E',
    warningFill:    '#FEF9C3',
    warningStroke:  '#EAB308',
    errorFill:      '#FEF2F2',
    errorStroke:    '#EF4444',
    canvasBg:       '#F8FAFC',
    edgeColor:      '#64748B',
    borderSubtle:   '#CBD5E1',
    textPrimary:    '#1E293B',
  },
  dark: {
    primaryFill:    '#1E3A5F',
    primaryStroke:  '#60A5FA',
    secondaryFill:  '#0C3347',
    secondaryStroke:'#38BDF8',
    successFill:    '#0D3321',
    successStroke:  '#4ADE80',
    warningFill:    '#3A2E00',
    warningStroke:  '#FACC15',
    errorFill:      '#3B0A0A',
    errorStroke:    '#F87171',
    canvasBg:       '#0F172A',
    edgeColor:      '#94A3B8',
    borderSubtle:   '#334155',
    textPrimary:    '#F1F5F9',
  },
};

export const INDIGO_VIOLET_THEME: ColorTheme = {
  id: 'indigo-violet',
  name: 'Indigo Violet',
  description: 'Modern, premium feel — great for presentations',
  light: {
    primaryFill:    '#EDE9FE',
    primaryStroke:  '#7C3AED',
    secondaryFill:  '#FCE7F3',
    secondaryStroke:'#DB2777',
    successFill:    '#ECFDF5',
    successStroke:  '#059669',
    warningFill:    '#FFF7ED',
    warningStroke:  '#EA580C',
    errorFill:      '#FFF1F2',
    errorStroke:    '#E11D48',
    canvasBg:       '#F5F3FF',
    edgeColor:      '#6D28D9',
    borderSubtle:   '#DDD6FE',
    textPrimary:    '#1E1B4B',
  },
  dark: {
    primaryFill:    '#2E1065',
    primaryStroke:  '#A78BFA',
    secondaryFill:  '#500724',
    secondaryStroke:'#F472B6',
    successFill:    '#022C22',
    successStroke:  '#34D399',
    warningFill:    '#431407',
    warningStroke:  '#FB923C',
    errorFill:      '#4C0519',
    errorStroke:    '#FB7185',
    canvasBg:       '#13111C',
    edgeColor:      '#A78BFA',
    borderSubtle:   '#4C1D95',
    textPrimary:    '#EDE9FE',
  },
};

export const NEUTRAL_PRO_THEME: ColorTheme = {
  id: 'neutral-pro',
  name: 'Neutral Pro',
  description: 'Minimal, print-friendly — loved by architects',
  light: {
    primaryFill:    '#F3F4F6',
    primaryStroke:  '#374151',
    secondaryFill:  '#E5E7EB',
    secondaryStroke:'#4B5563',
    successFill:    '#D1FAE5',
    successStroke:  '#065F46',
    warningFill:    '#FEF3C7',
    warningStroke:  '#92400E',
    errorFill:      '#FEE2E2',
    errorStroke:    '#991B1B',
    canvasBg:       '#FAFAFA',
    edgeColor:      '#6B7280',
    borderSubtle:   '#D1D5DB',
    textPrimary:    '#111827',
  },
  dark: {
    primaryFill:    '#27272A',
    primaryStroke:  '#A1A1AA',
    secondaryFill:  '#3F3F46',
    secondaryStroke:'#D4D4D8',
    successFill:    '#064E3B',
    successStroke:  '#6EE7B7',
    warningFill:    '#78350F',
    warningStroke:  '#FCD34D',
    errorFill:      '#7F1D1D',
    errorStroke:    '#FCA5A5',
    canvasBg:       '#18181B',
    edgeColor:      '#A1A1AA',
    borderSubtle:   '#52525B',
    textPrimary:    '#FAFAFA',
  },
};

export const OCEAN_TEAL_THEME: ColorTheme = {
  id: 'ocean-teal',
  name: 'Ocean Teal',
  description: 'Fresh, technical — great for API & sequence flows',
  light: {
    primaryFill:    '#CCFBF1',
    primaryStroke:  '#0D9488',
    secondaryFill:  '#CFFAFE',
    secondaryStroke:'#0891B2',
    successFill:    '#F0FDF4',
    successStroke:  '#16A34A',
    warningFill:    '#FEF9C3',
    warningStroke:  '#CA8A04',
    errorFill:      '#FFF1F2',
    errorStroke:    '#E11D48',
    canvasBg:       '#F0FDFA',
    edgeColor:      '#0F766E',
    borderSubtle:   '#99F6E4',
    textPrimary:    '#134E4A',
  },
  dark: {
    primaryFill:    '#0D3B33',
    primaryStroke:  '#2DD4BF',
    secondaryFill:  '#082F3E',
    secondaryStroke:'#22D3EE',
    successFill:    '#052E16',
    successStroke:  '#4ADE80',
    warningFill:    '#3A2800',
    warningStroke:  '#FACC15',
    errorFill:      '#4C0519',
    errorStroke:    '#FB7185',
    canvasBg:       '#021B17',
    edgeColor:      '#2DD4BF',
    borderSubtle:   '#115E59',
    textPrimary:    '#CCFBF1',
  },
};

export const MIDNIGHT_CODE_THEME: ColorTheme = {
  id: 'midnight-code',
  name: 'Midnight Code',
  description: 'Dark-first, IDE-inspired — devs love it',
  light: {
    primaryFill:    '#E8EAF6',
    primaryStroke:  '#3949AB',
    secondaryFill:  '#E3F2FD',
    secondaryStroke:'#1976D2',
    successFill:    '#E8F5E9',
    successStroke:  '#388E3C',
    warningFill:    '#FFF8E1',
    warningStroke:  '#F57F17',
    errorFill:      '#FCE4EC',
    errorStroke:    '#C62828',
    canvasBg:       '#FFFFFF',
    edgeColor:      '#546E7A',
    borderSubtle:   '#B0BEC5',
    textPrimary:    '#212121',
  },
  dark: {
    primaryFill:    '#2D2D44',
    primaryStroke:  '#89B4FA',
    secondaryFill:  '#1E2D3D',
    secondaryStroke:'#74C7EC',
    successFill:    '#1E2D1E',
    successStroke:  '#A6E3A1',
    warningFill:    '#2D2217',
    warningStroke:  '#F9E2AF',
    errorFill:      '#2D1E1E',
    errorStroke:    '#F38BA8',
    canvasBg:       '#1E1E2E',
    edgeColor:      '#6C7086',
    borderSubtle:   '#45475A',
    textPrimary:    '#CDD6F4',
  },
};

export const ALL_THEMES: ColorTheme[] = [
  SLATE_BLUE_THEME,
  INDIGO_VIOLET_THEME,
  NEUTRAL_PRO_THEME,
  OCEAN_TEAL_THEME,
  MIDNIGHT_CODE_THEME,
];

export const DEFAULT_THEME = SLATE_BLUE_THEME;

export function getThemeById(id: string): ColorTheme {
  return ALL_THEMES.find(t => t.id === id) ?? DEFAULT_THEME;
}
