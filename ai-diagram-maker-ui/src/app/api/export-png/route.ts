import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';

export async function POST(request: NextRequest) {
  try {
    const { svgContent, filename } = await request.json();

    if (!svgContent) {
      return NextResponse.json(
        { error: 'SVG content is required' },
        { status: 400 }
      );
    }

    // Convert SVG to PNG using Sharp
    const pngBuffer = await sharp(Buffer.from(svgContent))
      .png({
        quality: 100,
        compressionLevel: 6,
      })
      .toBuffer();

    // Return the PNG as a downloadable response
    return new Response(new Uint8Array(pngBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="${filename || `diagram-${Date.now()}.png`}"`,
        'Content-Length': pngBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('PNG export error:', error);
    return NextResponse.json(
      { error: 'Failed to convert SVG to PNG' },
      { status: 500 }
    );
  }
}
