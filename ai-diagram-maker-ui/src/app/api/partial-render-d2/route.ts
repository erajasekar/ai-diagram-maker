import { NextRequest, NextResponse } from "next/server";
import type { CompileOptions } from "@terrastruct/d2";

const D2_CONFIG = {
  layout: (process.env.D2_LAYOUT as 'dagre' | 'elk') || 'dagre',
  theme: parseInt(process.env.D2_THEME || '0')
};

const compileOptions: CompileOptions = {
    layout: D2_CONFIG.layout,
};

const renderOptions = {
  themeID: D2_CONFIG.theme
};

export async function POST(request: NextRequest) {
  try {
    const { d2Code } = await request.json();

    if (!d2Code || typeof d2Code !== 'string') {
      return NextResponse.json(
        { error: "D2 code is required and must be a string" },
        { status: 400 }
      );
    }

    // Import D2 dynamically to avoid SSR issues
    const { D2 } = await import("@terrastruct/d2");

    try {
      // Create D2 instance
      const d2 = new D2();

      // Compile D2 code
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await d2.compile(d2Code, compileOptions as any);

      // Render to SVG
      const svg = await d2.render(result.diagram, renderOptions);

      return NextResponse.json({ 
        success: true,
        svg: svg
      });
    } catch (compilationError: unknown) {
      console.error("D2 compilation error:", compilationError);
      
      // Extract meaningful error message
      let errorMessage = "Failed to compile D2 code";
      if (compilationError && typeof compilationError === 'object' && 'message' in compilationError) {
        errorMessage = String(compilationError.message);
      } else if (typeof compilationError === "string") {
        errorMessage = compilationError;
      }

      return NextResponse.json(
        { 
          success: false,
          error: errorMessage,
          details: String(compilationError)
        },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { 
        success: false,
        error: "Internal server error" 
      },
      { status: 500 }
    );
  }
}
