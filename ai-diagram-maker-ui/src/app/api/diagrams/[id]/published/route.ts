import { NextResponse } from 'next/server';
import { getUserIdFromRequest } from '@/lib/server/unified-auth';
import { findDiagramById } from '@/prisma/diagramFunctions';
import { getPrismaClientWithPublishedDiagram } from '@/prisma/db';
import { toImageFilename } from '@/lib/utils/slug';

/**
 * GET /api/diagrams/[id]/published
 * Returns whether the diagram is currently published (isPublic). Auth required; only for own diagram.
 * Also returns the public URL if published, reconstructed from stored title.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getUserIdFromRequest();
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: diagramId } = await params;
  if (!diagramId?.trim()) {
    return NextResponse.json({ error: 'Missing diagram id' }, { status: 400 });
  }

  const diagram = await findDiagramById(diagramId.trim(), auth.userId);
  if (!diagram) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const db = getPrismaClientWithPublishedDiagram();
  const row = await db.publishedDiagram.findUnique({
    where: { diagramId: diagramId.trim() },
    select: { isPublic: true, aspectRatio: true, title: true },
  });

  const published = !!(row?.isPublic);

  let publicUrl: string | null = null;
  if (published && row?.title) {
    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||
      'http://localhost:3000';
    const slug = toImageFilename(row.title);
    publicUrl = `${baseUrl}/img/${diagramId.trim()}/${slug}`;
  }

  return NextResponse.json({ published, aspectRatio: row?.aspectRatio ?? null, publicUrl });
}
