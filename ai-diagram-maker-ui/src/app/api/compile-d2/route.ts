import { NextRequest, NextResponse } from "next/server";
import type { CompileOptions } from "@terrastruct/d2";
import { D2 } from '@terrastruct/d2';
import { config } from '@/lib/config';

const getD2Config = () => {
  const d2Config = config.d2.server;
  return {
    layout: d2Config.layout,
    theme: d2Config.theme
  };
};

const getCompileOptions = (): CompileOptions => ({
  layout: getD2Config().layout,
});

const getRenderOptions = () => ({
  themeID: getD2Config().theme
});

export async function POST(request: NextRequest) {
  try {
    const { d2Code } = await request.json();

    if (!d2Code) {
      return NextResponse.json(
        { error: "D2 code is required" },
        { status: 400 }
      );
    }

  try {
      // Create D2 instance
      const d2 = new D2();

      // Compile D2 code
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await d2.compile(d2Code, getCompileOptions() as any);

      // Render to SVG
      const svg = await d2.render(result.diagram, getRenderOptions());
      console.log("Render options:", getRenderOptions());

      return NextResponse.json({ svg });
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
          error: errorMessage,
          details: String(compilationError)
        },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

