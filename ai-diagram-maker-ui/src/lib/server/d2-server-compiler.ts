/**
 * Server-side D2 Compiler
 * 
 * Handles D2 compilation in Node.js environments (API routes, server actions, etc.)
 * Uses the Node.js build of @terrastruct/d2 with proper WASM loading.
 */

import type { CompileOptions } from "@terrastruct/d2";
import { D2 } from '@terrastruct/d2';
import { config } from '@/lib/config';
import { preprocessD2Code } from '@/lib/d2-preprocessor';
import type { D2Diagram } from '@/types/drawio';

// D2 configuration - uses centralized config
const getD2Config = () => ({
  layout: config.d2.server.layout,
});

const getCompileOptions = (layoutOverride?: 'dagre' | 'elk'): CompileOptions => ({
  layout: layoutOverride ?? getD2Config().layout,
});

const getRenderOptions = (colorMode?: 'light' | 'dark', sketch?: boolean) => ({
  themeID: colorMode === 'dark' ? config.d2.darkThemeId : 0,
  ...(sketch === true ? { sketch: true } : {}),
});

export interface D2CompilationResult {
  svg?: string;
  diagram?: D2Diagram; // The compiled diagram JSON structure
  error?: string;
  details?: string;
}

/**
 * Server-side D2 Compiler
 * 
 * Note: This uses the Node.js build of D2, which has different WASM loading
 * than the browser build. Do not use this on the client side.
 */
class ServerD2Compiler {
  /**
   * Compile D2 code to SVG on the server
   */
  async compile(
    d2Code: string,
    colorMode?: 'light' | 'dark',
    sketch?: boolean,
    layout?: 'dagre' | 'elk',
  ): Promise<D2CompilationResult> {
    const startTime = performance.now();

    if (!d2Code?.trim()) {
      return { error: "D2 code is required" };
    }

    try {
      console.log(`🔧 D2_SERVER_COMPILER Starting server-side D2 compilation...`);

      // Create D2 instance - Node.js version handles WASM loading automatically
      const d2 = new D2();

      // Compile D2 code
      const processedD2Code = preprocessD2Code(d2Code);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await d2.compile(processedD2Code, getCompileOptions(layout) as any);

      // Render to SVG
      const svg = await d2.render(result.diagram, getRenderOptions(colorMode, sketch));

      const duration = performance.now() - startTime;
      console.log(`✅ D2_SERVER_COMPILER Server-side D2 compilation successful, SVG length: ${svg.length}, duration: ${duration.toFixed(2)}ms`);

      // Return both SVG and the diagram JSON structure
      return {
        svg,
        diagram: result.diagram as unknown as D2Diagram
      };
    } catch (compilationError: unknown) {
      console.error(`❌ D2_SERVER_COMPILER Server-side D2 compilation error:`, compilationError);

      // Extract meaningful error message
      let errorMessage = "Failed to compile D2 code";
      if (compilationError && typeof compilationError === 'object' && 'message' in compilationError) {
        errorMessage = String(compilationError.message);
      } else if (typeof compilationError === "string") {
        errorMessage = compilationError;
      }

      return {
        error: errorMessage,
        details: String(compilationError)
      };
    }
  }
}

// Create a singleton instance
const serverD2Compiler = new ServerD2Compiler();

/**
 * Compile D2 code to SVG on the server
 * 
 * @param d2Code - The D2 code to compile
 * @param colorMode - Optional color mode; darkThemeID is set conditionally
 * @returns Promise<D2CompilationResult> - The compilation result with SVG or error
 * 
 * @example
 * ```typescript
 * const result = await compileD2ServerSide('x -> y', 'dark');
 * if (result.svg) {
 *   console.log('SVG:', result.svg);
 * } else {
 *   console.error('Error:', result.error);
 * }
 * ```
 */
export async function compileD2ServerSide(
  d2Code: string,
  colorMode?: 'light' | 'dark',
  sketch?: boolean,
  layout?: 'dagre' | 'elk',
): Promise<D2CompilationResult> {
  return serverD2Compiler.compile(d2Code, colorMode, sketch, layout);
}

export default serverD2Compiler;
