/**
 * Title-to-filename slug for published diagram image URLs.
 * Used to build human-readable PNG filenames; empty/whitespace-only titles
 * produce ".png" — callers must use fallback "diagram.png" when building the public URL.
 *
 * @see docs/FEATURE-diagram-publishing-public-png.md
 */
export function toImageFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return (slug || 'diagram') + '.png';
}
