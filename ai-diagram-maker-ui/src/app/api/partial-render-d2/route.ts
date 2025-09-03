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

      console.log('==================================')
      console.log('Partial render D2 code:', d2Code);
      console.log('==================================')

      // Compile D2 code
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await d2.compile(d2Code, compileOptions as any);

      // Render to SVG
      const rawSvg = await d2.render(result.diagram, renderOptions);
      
      
      // Clean up malformed SVG (fix double closing tags)
      let cleanSvg = rawSvg;
      
      // Check for duplicate </svg> tags
      const svgCloseMatches = cleanSvg.match(/<\/svg>/g);
      if (svgCloseMatches && svgCloseMatches.length > 1) {
        //console.log('Found', svgCloseMatches.length, 'closing </svg> tags, cleaning...');
        
        // More sophisticated cleaning: find the last proper </svg> and remove duplicates before it
        const lastSvgIndex = cleanSvg.lastIndexOf('</svg>');
        if (lastSvgIndex !== -1) {
          // Keep everything up to (but not including) the last </svg>
          const beforeLastSvg = cleanSvg.substring(0, lastSvgIndex);
          // Remove any </svg> tags from that part
          const cleanedBeforeLastSvg = beforeLastSvg.replace(/<\/svg>/g, '');
          // Reconstruct with single closing tag
          cleanSvg = cleanedBeforeLastSvg + '</svg>';
        }
      }
      
      //console.log('Cleaned SVG ends with:', cleanSvg.substring(cleanSvg.length - 50));

      return NextResponse.json({ 
        success: true,
        svg: cleanSvg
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

      // Create fallback SVG with error message
      const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" width="400" height="200">
        <rect width="400" height="200" fill="#fef2f2" stroke="#ef4444" stroke-width="2" rx="8"/>
        <text x="200" y="80" text-anchor="middle" fill="#dc2626" font-family="Arial, sans-serif" font-size="16" font-weight="bold">
          Compile Failed
        </text>
        <text x="200" y="110" text-anchor="middle" fill="#7f1d1d" font-family="Arial, sans-serif" font-size="12">
          ${errorMessage.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}
        </text>
      </svg>`;

      // Always return status 200 for streaming compatibility
      return NextResponse.json({ 
        success: false,
        svg: fallbackSvg,
        error: errorMessage,
        details: String(compilationError)
      });
    }
  } catch (error) {
    console.error("API error:", error);
    
    // Create fallback SVG for internal server error
    const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" width="400" height="200">
      <rect width="400" height="200" fill="#fef2f2" stroke="#ef4444" stroke-width="2" rx="8"/>
      <text x="200" y="80" text-anchor="middle" fill="#dc2626" font-family="Arial, sans-serif" font-size="16" font-weight="bold">
        Internal Server Error
      </text>
      <text x="200" y="110" text-anchor="middle" fill="#7f1d1d" font-family="Arial, sans-serif" font-size="12">
        Unable to process D2 code
      </text>
    </svg>`;

    return NextResponse.json(
      { 
        success: false,
        svg: fallbackSvg,
        error: "Internal server error" 
      }
    );
  }
}
