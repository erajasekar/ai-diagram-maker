/**
 * Server-side D2 Compiler
 * 
 * Handles D2 compilation in Node.js environments (API routes, server actions, etc.)
 * Uses the Node.js build of @terrastruct/d2 with proper WASM loading.
 */

import type { CompileOptions } from "@terrastruct/d2";
import { D2 } from '@terrastruct/d2';
import { config } from '@/lib/config';
import type { D2Diagram } from '@/types/drawio';
import { injectThemeOverrides } from '@/lib/d2-theme-overrides';
import type { ColorThemePalette } from '@/config/color-themes';

// D2 configuration - uses centralized config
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
    palette?: ColorThemePalette
  ): Promise<D2CompilationResult> {
    const startTime = performance.now();

    if (!d2Code?.trim()) {
      return { error: "D2 code is required" };
    }

    const codeToCompile = (colorMode && palette)
      ? injectThemeOverrides(d2Code, palette, colorMode)
      : d2Code;

    if (colorMode && palette) {
      console.log(`[RAJA] D2_SERVER_COMPILER theme-overrides injected: mode=${colorMode} originalLen=${d2Code.length} compiledLen=${codeToCompile.length}`);
    }

    try {
      console.log(`🔧 D2_SERVER_COMPILER Starting server-side D2 compilation...`);

      // Create D2 instance - Node.js version handles WASM loading automatically
      const d2 = new D2();

      // Compile D2 code
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await d2.compile(codeToCompile, getCompileOptions() as any);

      // Render to SVG
      const svg = await d2.render(result.diagram, getRenderOptions());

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
 * @returns Promise<D2CompilationResult> - The compilation result with SVG or error
 * 
 * @example
 * ```typescript
 * const result = await compileD2ServerSide('x -> y');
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
  palette?: ColorThemePalette
): Promise<D2CompilationResult> {
  return serverD2Compiler.compile(d2Code, colorMode, palette);
}

export default serverD2Compiler;

