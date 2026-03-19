import { NextResponse } from 'next/server';
import { findPublicPublishedDiagramForRedirect } from '@/prisma/publishedDiagramFunctions';

/**
 * Public image route — no auth. Serves published diagram PNGs via 302 redirect to storage.
 * Returns 404 for unknown id, unpublished, or non-.png (do not leak existence).
 *
 * @see docs/FEATURE-diagram-publishing-public-png.md
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; filename: string }> }
) {
  const { id, filename } = await params;

  if (!filename.toLowerCase().endsWith('.png')) {
    return new NextResponse(null, { status: 404 });
  }

  if (!id?.trim()) {
    return new NextResponse(null, { status: 404 });
  }

  const row = await findPublicPublishedDiagramForRedirect(id.trim());
  if (!row) {
    return new NextResponse(null, { status: 404 });
  }
  // Append cache-busting query param so CDN/browsers fetch fresh content after republish.
  // Vercel Blob (and similar) overwrite same URL but CDN caches by URL; local provider ignores query string.
  const cacheBustedUrl = `${row.blobUrl}${row.blobUrl.includes('?') ? '&' : '?'}v=${row.updatedAt.getTime()}`;
  return NextResponse.redirect(cacheBustedUrl, 302);
}
