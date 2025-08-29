import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { d2Code } = await request.json();

    if (!d2Code) {
      return NextResponse.json(
        { error: "D2 code is required" },
        { status: 400 }
      );
    }

    // Import D2 dynamically to avoid SSR issues
    const { D2 } = await import("@terrastruct/d2");

    try {
      // Create D2 instance
      const d2 = new D2();

      // Compile D2 code
      const result = await d2.compile(d2Code);

      // Render to SVG
      const svg = await d2.render(result.diagram, result.renderOptions);

      return NextResponse.json({ svg });
    } catch (compilationError: unknown) {
      console.error("D2 compilation error:", compilationError);
      
      // Extract meaningful error message
      let errorMessage = "Failed to compile D2 code";
      if (compilationError.message) {
        errorMessage = compilationError.message;
      } else if (typeof compilationError === "string") {
        errorMessage = compilationError;
      }

      return NextResponse.json(
        { 
          error: errorMessage,
          details: compilationError.toString() 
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
