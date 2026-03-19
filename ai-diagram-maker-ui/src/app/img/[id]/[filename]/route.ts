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
  return NextResponse.redirect(row.blobUrl, 302);
}
