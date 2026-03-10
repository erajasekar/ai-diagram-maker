/** D2 code block languages (label: |lang) */
export const CODE_BLOCK_LANGUAGES = [
  'python',
  'go',
  'javascript',
  'typescript',
  'java',
  'csharp',
  'rust',
  'sql',
  'bash',
  'json',
  'yaml',
  'md',
] as const;

export type CodeBlockLanguage = (typeof CODE_BLOCK_LANGUAGES)[number];

export interface CodeBlockEditDialogProps {
  value: string;
  language: string;
  onChange: (content: string, language?: string) => void;
  /** Short label for the trigger chip (e.g. "Go", "Python") */
  previewLabel?: string;
}
