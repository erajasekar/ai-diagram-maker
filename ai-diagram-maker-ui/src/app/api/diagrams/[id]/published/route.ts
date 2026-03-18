import { NextResponse } from 'next/server';
import { getUserIdFromRequest } from '@/lib/server/unified-auth';
import { findDiagramById } from '@/prisma/diagramFunctions';
import { getPrismaClientWithPublishedDiagram } from '@/prisma/db';

/**
 * GET /api/diagrams/[id]/published
 * Returns whether the diagram is currently published (isPublic). Auth required; only for own diagram.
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
    select: { isPublic: true, aspectRatio: true },
  });

  const published = !!(row?.isPublic);
  return NextResponse.json({ published, aspectRatio: row?.aspectRatio ?? null });
}
