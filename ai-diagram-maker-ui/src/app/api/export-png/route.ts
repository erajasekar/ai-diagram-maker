import { NextRequest, NextResponse } from 'next/server';
import { exportD2ToPng, extractBase64FromMCPResponse } from '@/lib/d2-mcp-client';

export async function POST(request: NextRequest) {
  try {
    const { d2Code, filename } = await request.json();

    if (!d2Code) {
      return NextResponse.json(
        { error: 'D2 code is required' },
        { status: 400 }
      );
    }

    // Export D2 code to PNG using MCP server
    const base64Data = await exportD2ToPng(d2Code);
    
    // Convert base64 to buffer
    const pngBuffer = extractBase64FromMCPResponse(base64Data);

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
    
    // Provide more specific error messages
    let errorMessage = 'Failed to export D2 diagram to PNG';
    if (error instanceof Error) {
      if (error.message.includes('Connection timeout')) {
        errorMessage = 'D2 MCP server connection timeout. Please try again.';
      } else if (error.message.includes('Failed to connect')) {
        errorMessage = 'Unable to connect to D2 MCP server. Please check server availability.';
      } else {
        errorMessage = error.message;
      }
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
