import { NextResponse } from 'next/server';
import { getPrismaClientWithPublishedDiagram } from '@/prisma/db';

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

  const db = getPrismaClientWithPublishedDiagram();
  const row = await db.publishedDiagram.findUnique({
    where: { diagramId: id.trim() },
    select: { blobUrl: true, isPublic: true },
  });

  if (!row || !row.isPublic) {
    return new NextResponse(null, { status: 404 });
  }

  return NextResponse.redirect(row.blobUrl, 302);
}
