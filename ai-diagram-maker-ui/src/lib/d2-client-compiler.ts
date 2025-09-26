import type { CompileOptions } from "@terrastruct/d2";
import { D2 } from '@terrastruct/d2';
import { config } from '@/lib/config';

// D2 configuration - uses centralized config
const getD2Config = () => {
  const d2Config = config.d2.client;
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

  async compile(d2Code: string, isStreaming: boolean = false): Promise<D2CompilationResult> {
    const compilationId = ++this.lastCompilationId;
    const startTime = performance.now();
    
    console.log(`🔧 RAJA D2_COMPILER compile called:`, { 
      compilationId, 
      isStreaming, 
      d2CodeLength: d2Code?.length || 0,
      d2CodePreview: d2Code?.substring(0, 100) + (d2Code?.length > 100 ? '...' : '')
    });
    
    if (!d2Code?.trim()) {
      console.log(`🔧 RAJA D2_COMPILER compile: Empty D2 code, returning error`);
      return { error: "D2 code is required" };
    }

    // If this is a streaming compilation, cancel any previous streaming compilation
    if (isStreaming) {
      console.log(`🔧 RAJA D2_COMPILER compile: Cancelling previous streaming compilation`);
      this.cancelCurrentCompilation();
      this.isStreamingCompilation = true;
    }

    // Create abort controller for this compilation
    const controller = new AbortController();
    this.currentCompilationController = controller;
    console.log(`🔧 RAJA D2_COMPILER compile: Created abort controller for compilation ${compilationId}`);

    try {
      // Check  if compilation was cancelled
      if (controller.signal.aborted) {
        console.log(`🔧 RAJA D2_COMPILER Compilation ${compilationId} cancelled after initialization`);
        return { error: "Compilation cancelled" };
      }

      //TODO : Single D2 instance is not working for editing diagram, so we are creating a new instance for each compilation.
      console.log(`🔧 RAJA D2_COMPILER Creating new D2 instance for compilation ${compilationId}`);
      const d2 = new D2();
      const initTime = performance.now() - startTime;
      
      const compilationType = isStreaming ? 'streaming' : 'regular';
      console.log(`🔧 D2_COMPILER Starting ${compilationType} D2 compilation ${compilationId}... Initialization time: ${initTime.toFixed(2)}ms`);
      console.log(`🔧 RAJA D2_COMPILER Starting ${compilationType} D2 compilation ${compilationId}... Initialization time: ${initTime.toFixed(2)}ms`);
      
      // Check if compilation was cancelled before compiling
      if (controller.signal.aborted) {
        console.log(`🔧 RAJA D2_COMPILER Compilation ${compilationId} cancelled before D2 compile`);
        return { error: "Compilation cancelled" };
      }

      console.log(`🔧 RAJA D2_COMPILER About to call d2.compile for compilation ${compilationId}`);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await d2.compile(d2Code, getCompileOptions() as any);
      console.log(`🔧 RAJA D2_COMPILER d2.compile completed for compilation ${compilationId}:`, { 
        hasDiagram: !!result.diagram,
        diagramType: typeof result.diagram
      });

      // Check if compilation was cancelled before rendering
      if (controller.signal.aborted) {
        console.log(`🔧 RAJA D2_COMPILER Compilation ${compilationId} cancelled before rendering`);
        return { error: "Compilation cancelled" };
      }

      console.log(`🔧 RAJA D2_COMPILER About to render SVG for compilation ${compilationId}`);
      // Render to SVG
      const svg = await d2.render(result.diagram, getRenderOptions());
      console.log(`🔧 RAJA D2_COMPILER SVG rendering completed for compilation ${compilationId}:`, { 
        svgLength: svg?.length || 0,
        svgPreview: svg?.substring(0, 100) + (svg?.length > 100 ? '...' : '')
      });

      // Final check if compilation was cancelled
      if (controller.signal.aborted) {
        console.log(`🔧 RAJA D2_COMPILER Compilation ${compilationId} cancelled after rendering`);
        return { error: "Compilation cancelled" };
      }

      const duration = performance.now() - startTime;
      console.log(`✅ D2_COMPILER ${compilationType} D2 compilation ${compilationId} successful, SVG length: ${svg.length}, duration: ${duration.toFixed(2)}ms`);
      console.log(`🔧 RAJA D2_COMPILER ${compilationType} D2 compilation ${compilationId} successful, SVG length: ${svg.length}, duration: ${duration.toFixed(2)}ms`);
      
      // Clear the controller if this compilation completed successfully
      if (this.currentCompilationController === controller) {
        console.log(`🔧 RAJA D2_COMPILER Clearing controller for successful compilation ${compilationId}`);
        this.currentCompilationController = null;
        if (isStreaming) {
          this.isStreamingCompilation = false;
        }
      }
      
      return { svg };
    } catch (compilationError: unknown) {
      console.log(`🔧 RAJA D2_COMPILER Compilation ${compilationId} caught error:`, compilationError);
      
      // Don't log errors for cancelled compilations
      if (controller.signal.aborted) {
        console.log(`🔧 RAJA D2_COMPILER Compilation ${compilationId} was cancelled`);
        return { error: "Compilation cancelled" };
      }

      console.error(`❌ Client-side D2 compilation ${compilationId} error:`, compilationError);
      console.error(`🔧 RAJA D2_COMPILER Client-side D2 compilation ${compilationId} error:`, compilationError);
      
      // Clear the controller on error
      if (this.currentCompilationController === controller) {
        console.log(`🔧 RAJA D2_COMPILER Clearing controller for failed compilation ${compilationId}`);
        this.currentCompilationController = null;
        if (isStreaming) {
          this.isStreamingCompilation = false;
        }
      }
      
      // Extract meaningful error message
      let errorMessage = "Failed to compile D2 code";
      if (compilationError && typeof compilationError === 'object' && 'message' in compilationError) {
        errorMessage = String(compilationError.message);
        console.log(`🔧 RAJA D2_COMPILER Extracted error message from object:`, errorMessage);
      } else if (typeof compilationError === "string") {
        errorMessage = compilationError;
        console.log(`🔧 RAJA D2_COMPILER Using string error message:`, errorMessage);
      } else {
        console.log(`🔧 RAJA D2_COMPILER Using default error message:`, errorMessage);
      }

      console.log(`🔧 RAJA D2_COMPILER Returning error result:`, { errorMessage, details: String(compilationError) });
      return {
        error: errorMessage,
        details: String(compilationError)
      };
    }
  }

  // Cancel current compilation if one is running
  private cancelCurrentCompilation(): void {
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
  async compileDebounced(d2Code: string, debounceMs: number = 300): Promise<D2CompilationResult> {
    return new Promise((resolve) => {
      // Cancel any existing timeout
      if (this.streamingCompilationTimeout) {
        clearTimeout(this.streamingCompilationTimeout);
      }

      // Set new timeout
      this.streamingCompilationTimeout = setTimeout(async () => {
        const result = await this.compile(d2Code, true);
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
export async function compileD2ClientSide(d2Code: string, isStreaming: boolean = false): Promise<D2CompilationResult> {
  return clientD2Compiler.compile(d2Code, isStreaming);
}

// Export debounced compilation function for streaming scenarios
export async function compileD2ClientSideDebounced(d2Code: string, debounceMs: number = 300): Promise<D2CompilationResult> {
  return clientD2Compiler.compileDebounced(d2Code, debounceMs);
}

// Export function to check if compiler is ready
export async function isD2CompilerReady(): Promise<boolean> {
  return clientD2Compiler.isReady();
}

export default clientD2Compiler;
