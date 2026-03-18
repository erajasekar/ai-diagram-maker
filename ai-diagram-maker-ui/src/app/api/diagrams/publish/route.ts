import { NextResponse } from 'next/server';
import { getUserIdFromRequest } from '@/lib/server/unified-auth';
import { findDiagramById } from '@/prisma/diagramFunctions';
import { getPrismaClientWithPublishedDiagram } from '@/prisma/db';
import { storage } from '@/lib/storage';
import { toImageFilename } from '@/lib/utils/slug';

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_ASPECT_RATIOS = new Set(['original', '1:1', '4:3', '16:9', 'a4-landscape', 'a4-portrait']);

export async function POST(req: Request) {
  const auth = await getUserIdFromRequest();
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const image = formData.get('image') as File | null;
  const diagramIdRaw = formData.get('diagramId') as string | null;
  const title = formData.get('title') as string | null;
  const aspectRatioRaw = formData.get('aspectRatio') as string | null;
  const diagramId = diagramIdRaw?.trim() ?? '';

  if (!image || !diagramId || title === null || !aspectRatioRaw) {
    return NextResponse.json({ error: 'Missing required fields: image, diagramId, title, aspectRatio' }, { status: 400 });
  }

  const titleStr = typeof title === 'string' ? title.trim() : '';
  if (titleStr === '') {
    return NextResponse.json({ error: 'Title cannot be empty' }, { status: 400 });
  }
  const aspectRatio = aspectRatioRaw.trim();
  if (!ALLOWED_ASPECT_RATIOS.has(aspectRatio)) {
    return NextResponse.json({ error: 'Invalid aspectRatio' }, { status: 400 });
  }

  if (image.size === 0) {
    return NextResponse.json({ error: 'Image file is empty' }, { status: 400 });
  }
  if (image.size > MAX_IMAGE_SIZE_BYTES) {
    return NextResponse.json({ error: 'Image file too large' }, { status: 413 });
  }
  const contentType = image.type;
  if (contentType && contentType !== 'image/png') {
    return NextResponse.json({ error: 'Only PNG images are allowed' }, { status: 400 });
  }

  const diagram = await findDiagramById(diagramId, auth.userId);
  if (!diagram) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const key = `diagrams/${diagramId}.png`;
  try {
    const { url: blobUrl } = await storage.upload(key, image, { contentType: 'image/png' });
    const db = getPrismaClientWithPublishedDiagram();
    await db.publishedDiagram.upsert({
      where: { diagramId },
      create: {
        diagramId,
        userId: auth.userId,
        blobUrl,
        title: titleStr,
        format: 'png',
        aspectRatio,
        isPublic: true,
      },
      update: {
        blobUrl,
        title: titleStr,
        isPublic: true,
        aspectRatio,
        updatedAt: new Date(),
      },
    });
  } catch (err) {
    console.error('Publish failed:', err);
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }

  const slug = toImageFilename(titleStr);
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||
    'http://localhost:3000';
  const publicUrl = `${baseUrl}/img/${diagramId}/${slug}`;

  return NextResponse.json({ publicUrl });
}
