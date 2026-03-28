import type { CompileOptions } from "@terrastruct/d2";
import { D2 } from '@terrastruct/d2';
import { config } from '@/lib/config';
import type { D2Diagram } from '@/types/drawio';
import { isSequenceDiagram } from '@/lib/d2-parser/diagram-type-detector';
import { type D2LayoutEngine, DEFAULT_LAYOUT_ENGINE } from '@/lib/d2-layout-utils';
import { extractConnectionFontSizeFromD2Code, applyEdgeFontSizeToSvg } from '@/lib/svg-edge-font-size';
import { preprocessD2Code } from '@/lib/d2-preprocessor';

// Hardcoded layout for XML/Draw.io export to ensure consistent rendering
const D2_XML_EXPORT_LAYOUT = 'dagre' as const;

import { D2_COMPILER_CONSTANTS } from '@/lib/constants/drawio-constants';

// Client-side dark theme ID — client bundles can't read server-only env vars
const D2_DARK_THEME_ID = 200;

// D2 configuration - uses centralized config
const getD2Config = () => ({
  layout: config.d2.client.layout,
});

const getCompileOptions = (forXmlExport: boolean = false, layoutOverride?: D2LayoutEngine): CompileOptions => ({
  layout: forXmlExport ? D2_XML_EXPORT_LAYOUT : (layoutOverride ?? getD2Config().layout ?? DEFAULT_LAYOUT_ENGINE),
});

const getRenderOptions = (colorMode?: 'light' | 'dark', sketch?: boolean) => ({
  themeID: colorMode === 'dark' ? D2_DARK_THEME_ID : 0,
  ...(sketch === true ? { sketch: true } : {}),
});

export interface D2CompilationResult {
  svg?: string;
  diagram?: D2Diagram; // The compiled diagram JSON structure
  error?: string;
  details?: string;
}

// Client-side D2 compiler class
class ClientD2Compiler {
  private d2Instance: D2 | null = null;
  private initializationPromise: Promise<void> | null = null;

  // Debouncing and cancellation for streaming compilations
  private streamingCompilationTimeout: NodeJS.Timeout | null = null;
  private currentCompilationController: AbortController | null = null;
  private lastCompilationId = 0;

  // Separate tracking for regular vs streaming compilations
  private isStreamingCompilation = false;

  private async initializeD2(): Promise<void> {
    if (this.d2Instance) {
      return;
    }

    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = (async () => {
      try {
        console.log('🔧 Initializing client-side D2 compiler...');
        this.d2Instance = new D2();
        console.log('✅ Client-side D2 compiler initialized successfully');
      } catch (error) {
        console.error('❌ Failed to initialize D2 compiler:', error);
        throw error;
      }
    })();

    return this.initializationPromise;
  }

  async compile(d2Code: string, isStreaming: boolean = false, forXmlExport: boolean = false, colorMode?: 'light' | 'dark', layoutEngine?: D2LayoutEngine, sketch?: boolean): Promise<D2CompilationResult> {
    const compilationId = ++this.lastCompilationId;
    const startTime = performance.now();

    if (!d2Code?.trim()) {
      return { error: "D2 code is required" };
    }

    // If this is a streaming compilation, cancel any previous streaming compilation
    if (isStreaming) {
      this.cancelCurrentCompilation();
      this.isStreamingCompilation = true;
    }

    // Create abort controller for this compilation
    const controller = new AbortController();
    this.currentCompilationController = controller;

    try {
      // Check  if compilation was cancelled
      if (controller.signal.aborted) {
        console.log(`🚫 Compilation ${compilationId} cancelled after initialization`);
        return { error: "Compilation cancelled" };
      }

      //TODO : Single D2 instance is not working for editing diagram, so we are creating a new instance for each compilation.
      const d2 = new D2();
      const initTime = performance.now() - startTime;

      const compilationType = isStreaming ? 'streaming' : 'regular';
      console.log(`🔧 D2_COMPILER Starting ${compilationType} D2 compilation ${compilationId}... Initialization time: ${initTime.toFixed(2)}ms`);

      // Check if compilation was cancelled before compiling
      if (controller.signal.aborted) {
        console.log(`🚫 D2_COMPILER Compilation ${compilationId} cancelled before D2 compile`);
        return { error: "Compilation cancelled" };
      }

      const processedD2Code = preprocessD2Code(d2Code, isStreaming);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await d2.compile(processedD2Code, getCompileOptions(forXmlExport, layoutEngine) as any);

      // Check if compilation was cancelled before rendering
      if (controller.signal.aborted) {
        console.log(`🚫 D2_COMPILER Compilation ${compilationId} cancelled before rendering`);
        return { error: "Compilation cancelled" };
      }

      // Render to SVG
      let svg = await d2.render(result.diagram, getRenderOptions(colorMode, sketch));

      // D2 glob rules for (* -> *)[*]: { style.font-size: N } are not applied to edge labels.
      // Post-process SVG to apply connection font-size to edge label text elements.
      const connectionFontSize = extractConnectionFontSizeFromD2Code(processedD2Code);
      if (connectionFontSize) {
        svg = applyEdgeFontSizeToSvg(svg, connectionFontSize);
      }

      // Final check if compilation was cancelled
      if (controller.signal.aborted) {
        console.log(`🚫 Compilation ${compilationId} cancelled after rendering`);
        return { error: "Compilation cancelled" };
      }

      const duration = performance.now() - startTime;
      console.log(`✅ D2_COMPILER ${compilationType} D2 compilation ${compilationId} successful, SVG length: ${svg.length}, duration: ${duration.toFixed(2)}ms`);

      // Clear the controller if this compilation completed successfully
      if (this.currentCompilationController === controller) {
        this.currentCompilationController = null;
        if (isStreaming) {
          this.isStreamingCompilation = false;
        }
      }

      // Return both SVG and the diagram JSON structure
      // Add isSequenceDiagram flag to the diagram object for proper Draw.io conversion
      const diagram = result.diagram as unknown as D2Diagram;
      if (isSequenceDiagram(d2Code)) {
        (diagram as any).isSequenceDiagram = true;
      }

      return {
        svg,
        diagram
      };
    } catch (compilationError: unknown) {
      // Don't log errors for cancelled compilations
      if (controller.signal.aborted) {
        console.log(`🚫 D2_COMPILER Compilation ${compilationId} was cancelled`);
        return { error: "Compilation cancelled" };
      }

      console.error(`❌ Client-side D2 compilation ${compilationId} error:`, compilationError);

      // Clear the controller on error
      if (this.currentCompilationController === controller) {
        this.currentCompilationController = null;
        if (isStreaming) {
          this.isStreamingCompilation = false;
        }
      }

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

  // Cancel current compilation if one is running
  cancelCurrentCompilation(): void {
    if (this.currentCompilationController) {
      console.log('🚫 Cancelling previous compilation...');
      this.currentCompilationController.abort();
      this.currentCompilationController = null;
    }

    // Clear any pending streaming compilation timeout
    if (this.streamingCompilationTimeout) {
      clearTimeout(this.streamingCompilationTimeout);
      this.streamingCompilationTimeout = null;
    }
  }

  // Debounced compilation for streaming - only compile after a delay with no new requests
  async compileDebounced(d2Code: string, debounceMs: number = D2_COMPILER_CONSTANTS.defaultDebounceMs, colorMode?: 'light' | 'dark', layoutEngine?: D2LayoutEngine, sketch?: boolean): Promise<D2CompilationResult> {
    return new Promise((resolve) => {
      // Cancel any existing timeout
      if (this.streamingCompilationTimeout) {
        clearTimeout(this.streamingCompilationTimeout);
      }

      // Set new timeout
      this.streamingCompilationTimeout = setTimeout(async () => {
        const result = await this.compile(d2Code, true, false, colorMode, layoutEngine, sketch);
        resolve(result);
      }, debounceMs);
    });
  }

  // Method to check if the compiler is ready
  async isReady(): Promise<boolean> {
    try {
      await this.initializeD2();
      return this.d2Instance !== null;
    } catch {
      return false;
    }
  }
}

// Create a singleton instance
const clientD2Compiler = new ClientD2Compiler();

// Export the main compilation function
export async function compileD2ClientSide(d2Code: string, isStreaming: boolean = false, forXmlExport: boolean = false, colorMode?: 'light' | 'dark', layoutEngine?: D2LayoutEngine, sketch?: boolean): Promise<D2CompilationResult> {
  return clientD2Compiler.compile(d2Code, isStreaming, forXmlExport, colorMode, layoutEngine, sketch);
}

// Export debounced compilation function for streaming scenarios
export async function compileD2ClientSideDebounced(d2Code: string, debounceMs: number = D2_COMPILER_CONSTANTS.defaultDebounceMs, colorMode?: 'light' | 'dark', layoutEngine?: D2LayoutEngine, sketch?: boolean): Promise<D2CompilationResult> {
  return clientD2Compiler.compileDebounced(d2Code, debounceMs, colorMode, layoutEngine, sketch);
}

// Cancel any in-flight streaming compilation before starting a final (non-streaming) compile
export function cancelCurrentD2Compilation(): void {
  clientD2Compiler.cancelCurrentCompilation();
}

// Export function to check if compiler is ready
export async function isD2CompilerReady(): Promise<boolean> {
  return clientD2Compiler.isReady();
}

export default clientD2Compiler;
