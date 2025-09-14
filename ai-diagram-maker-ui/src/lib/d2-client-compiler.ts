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

  async compile(d2Code: string): Promise<D2CompilationResult> {
    if (!d2Code?.trim()) {
      return { error: "D2 code is required" };
    }

    try {
      // Ensure D2 is initialized
      await this.initializeD2();
      
      if (!this.d2Instance) {
        throw new Error('D2 instance not initialized');
      }

      console.log('🔧 Compiling D2 code on client side...');
      
      // Fall back to server-side compilation since client-side has API issues
      console.log('🔄 Falling back to server-side D2 compilation...');
      
      const response = await fetch('/api/compile-d2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ d2Code }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Server-side compilation failed');
      }

      const result = await response.json();
      const svg = result.svg;
      
      console.log('✅ Server-side D2 compilation successful, SVG length:', svg?.length);
      
      if (!svg || typeof svg !== 'string') {
        throw new Error('No SVG output generated from server-side D2 compilation');
      }
      
      return { svg };
    } catch (compilationError: unknown) {
      console.error('❌ Client-side D2 compilation error:', compilationError);
      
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
export async function compileD2ClientSide(d2Code: string): Promise<D2CompilationResult> {
  return clientD2Compiler.compile(d2Code);
}

// Export function to check if compiler is ready
export async function isD2CompilerReady(): Promise<boolean> {
  return clientD2Compiler.isReady();
}

export default clientD2Compiler;
