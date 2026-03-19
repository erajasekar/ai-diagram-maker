import { NextResponse } from 'next/server';
import { getUserIdFromRequest } from '@/lib/server/unified-auth';
import { unpublishDiagram } from '@/prisma/publishedDiagramFunctions';

export async function POST(req: Request) {
  const auth = await getUserIdFromRequest();
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { diagramId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const diagramId = body.diagramId;
  if (typeof diagramId !== 'string' || !diagramId.trim()) {
    return NextResponse.json({ error: 'Missing or invalid diagramId' }, { status: 400 });
  }

  try {
    await unpublishDiagram(diagramId.trim(), auth.userId);
  } catch {
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
