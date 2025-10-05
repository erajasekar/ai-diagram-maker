/**
 * Server-side D2 Compiler
 * 
 * Handles D2 compilation in Node.js environments (API routes, server actions, etc.)
 * Uses the Node.js build of @terrastruct/d2 with proper WASM loading.
 */

import type { CompileOptions } from "@terrastruct/d2";
import { D2 } from '@terrastruct/d2';
import { config } from '@/lib/config';

// D2 configuration - uses centralized config
const getD2Config = () => {
  const d2Config = config.d2.server;
  console.log('🔧 RAJA getD2Config - d2Config.layout:', d2Config.layout);
  console.log('🔧 RAJA getD2Config - d2Config.theme:', d2Config.theme);
  return {
    layout: d2Config.layout,
    theme: d2Config.theme
  };
};

const getCompileOptions = (): CompileOptions => {
  const d2Config = getD2Config();
  const options = {
    layout: d2Config.layout,
  };
  console.log('🔧 RAJA getCompileOptions - layout value:', d2Config.layout);
  console.log('🔧 RAJA getCompileOptions - final options:', JSON.stringify(options, null, 2));
  return options;
};

const getRenderOptions = () => {
  const d2Config = getD2Config();
  const options = {
    themeID: d2Config.theme
  };
  console.log('🔧 RAJA getRenderOptions - theme value:', d2Config.theme);
  console.log('🔧 RAJA getRenderOptions - final options:', JSON.stringify(options, null, 2));
  return options;
};

export interface D2CompilationResult {
  svg?: string;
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
  async compile(d2Code: string): Promise<D2CompilationResult> {
    const startTime = performance.now();
    
    if (!d2Code?.trim()) {
      return { error: "D2 code is required" };
    }

    try {
      console.log(`🔧 D2_SERVER_COMPILER Starting server-side D2 compilation...`);
      
      const compileOptions = getCompileOptions();
      console.log(`🔧 RAJA D2 compile OPTIONS:`, JSON.stringify(compileOptions, null, 2));
      console.log(`🔧 RAJA D2 compile OPTIONS type check - layout is:`, typeof compileOptions.layout, compileOptions.layout);
      
      const renderOptions = getRenderOptions();
      console.log(`🔧 RAJA D2 render OPTIONS:`, JSON.stringify(renderOptions, null, 2));
      
      // Create D2 instance - Node.js version handles WASM loading automatically
      const d2 = new D2();

      // Compile D2 code
      console.log('🔧 RAJA About to call d2.compile with options:', JSON.stringify(compileOptions, null, 2));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await d2.compile(d2Code, compileOptions as any);

      // Render to SVG
      const svg = await d2.render(result.diagram, getRenderOptions());

      const duration = performance.now() - startTime;
      console.log(`✅ D2_SERVER_COMPILER Server-side D2 compilation successful, SVG length: ${svg.length}, duration: ${duration.toFixed(2)}ms`);
      
      return { svg };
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
export async function compileD2ServerSide(d2Code: string): Promise<D2CompilationResult> {
  return serverD2Compiler.compile(d2Code);
}

export default serverD2Compiler;

