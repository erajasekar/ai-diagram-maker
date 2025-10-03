/**
 * Example: Using the Rate-Limited Diagram Generation API
 * 
 * This example shows how to call the /api/v1/diagrams/generate endpoint
 * with browser fingerprint-based rate limiting.
 */

// ============================================
// 1. Generate Browser Fingerprint
// ============================================

/**
 * Simple browser fingerprint generation
 * For production, use a library like FingerprintJS (https://github.com/fingerprintjs/fingerprintjs)
 */
function generateBrowserFingerprint(): string {
  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency || 'unknown',
  ];
  
  const fingerprint = components.join('|');
  
  // Simple hash (for production, use a proper hashing library)
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  
  return Math.abs(hash).toString(36);
}

// ============================================
// 2. API Request with Rate Limiting
// ============================================

interface DiagramGenerationRequest {
  userPrompt: string;
  diagramType?: string;
  browserFingerprint?: string;
  useMock?: boolean;
}

interface DiagramGenerationSuccess {
  success: true;
  svg: string;
  d2Code: string;
  text: string;
}

interface DiagramGenerationError {
  success: false;
  error: string;
  details: string;
  rateLimitError?: {
    limit: number;
    remaining: number;
    resetAt: string;
    retryAfter: number;
  };
}

type DiagramGenerationResponse = DiagramGenerationSuccess | DiagramGenerationError;

interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetAt: Date;
}

/**
 * Call the diagram generation API with rate limiting
 */
async function generateDiagram(
  apiKey: string,
  userPrompt: string,
  diagramType?: string
): Promise<{
  response: DiagramGenerationResponse;
  rateLimit?: RateLimitInfo;
}> {
  const browserFingerprint = generateBrowserFingerprint();
  
  const requestBody: DiagramGenerationRequest = {
    userPrompt,
    diagramType,
    browserFingerprint,
  };
  
  const response = await fetch('https://your-app.vercel.app/api/v1/diagrams/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(requestBody),
  });
  
  // Extract rate limit headers
  const rateLimit: RateLimitInfo | undefined = response.headers.get('X-RateLimit-Limit') ? {
    limit: parseInt(response.headers.get('X-RateLimit-Limit') || '0'),
    remaining: parseInt(response.headers.get('X-RateLimit-Remaining') || '0'),
    resetAt: new Date(response.headers.get('X-RateLimit-Reset') || ''),
  } : undefined;
  
  const data = await response.json() as DiagramGenerationResponse;
  
  return { response: data, rateLimit };
}

// ============================================
// 3. Usage Examples
// ============================================

/**
 * Example 1: Basic Usage
 */
async function example1_basicUsage() {
  const apiKey = 'ak_live_your_api_key_here';
  
  try {
    const { response, rateLimit } = await generateDiagram(
      apiKey,
      'Create a simple flowchart showing user authentication process',
      'flowchart'
    );
    
    if (response.success) {
      console.log('✅ Diagram generated successfully!');
      console.log('SVG length:', response.svg.length);
      console.log('D2 code length:', response.d2Code.length);
      
      if (rateLimit) {
        console.log(`Rate limit: ${rateLimit.remaining}/${rateLimit.limit} remaining`);
        console.log('Resets at:', rateLimit.resetAt.toLocaleString());
      }
    } else {
      console.error('❌ Generation failed:', response.error);
      console.error('Details:', response.details);
    }
  } catch (error) {
    console.error('❌ Request failed:', error);
  }
}

/**
 * Example 2: Handle Rate Limit Errors
 */
async function example2_handleRateLimitError() {
  const apiKey = 'ak_live_your_api_key_here';
  
  try {
    const { response, rateLimit } = await generateDiagram(
      apiKey,
      'Create an architecture diagram',
      'architecture'
    );
    
    if (!response.success && response.rateLimitError) {
      console.error('⚠️  Rate limit exceeded!');
      console.error(`Limit: ${response.rateLimitError.limit} requests/day`);
      console.error(`Remaining: ${response.rateLimitError.remaining}`);
      console.error(`Reset at: ${response.rateLimitError.resetAt}`);
      console.error(`Retry after: ${response.rateLimitError.retryAfter} seconds`);
      
      // Calculate user-friendly retry time
      const retryDate = new Date(response.rateLimitError.resetAt);
      console.error(`Please try again at: ${retryDate.toLocaleString()}`);
      
      // Optionally, schedule a retry
      const retryInMs = response.rateLimitError.retryAfter * 1000;
      setTimeout(() => {
        console.log('Retrying...');
        example2_handleRateLimitError();
      }, retryInMs);
    } else if (response.success) {
      console.log('✅ Diagram generated successfully!');
    }
  } catch (error) {
    console.error('❌ Request failed:', error);
  }
}

/**
 * Example 3: Display Rate Limit Info to User
 */
async function example3_displayRateLimitInfo() {
  const apiKey = 'ak_live_your_api_key_here';
  
  const { response, rateLimit } = await generateDiagram(
    apiKey,
    'Create a network diagram',
    'network'
  );
  
  if (rateLimit) {
    // Update UI with rate limit info
    const percentage = (rateLimit.remaining / rateLimit.limit) * 100;
    
    console.log('Rate Limit Status:');
    console.log(`  Used: ${rateLimit.limit - rateLimit.remaining}/${rateLimit.limit}`);
    console.log(`  Remaining: ${rateLimit.remaining} (${percentage.toFixed(0)}%)`);
    console.log(`  Resets: ${rateLimit.resetAt.toLocaleString()}`);
    
    // Show warning if running low
    if (rateLimit.remaining < 3) {
      console.warn('⚠️  You are running low on requests. Consider upgrading your plan.');
    }
  }
  
  if (response.success) {
    console.log('✅ Diagram generated!');
  }
}

/**
 * Example 4: React Component with Rate Limiting
 */
// Example React hook for rate-limited diagram generation
/*
import { useState, useEffect } from 'react';

interface UseDiagramGeneratorProps {
  apiKey: string;
}

function useDiagramGenerator({ apiKey }: UseDiagramGeneratorProps) {
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const generateDiagram = async (prompt: string, type?: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const { response, rateLimit: newRateLimit } = await generateDiagram(
        apiKey,
        prompt,
        type
      );
      
      if (newRateLimit) {
        setRateLimit(newRateLimit);
      }
      
      if (!response.success) {
        if (response.rateLimitError) {
          setError(`Rate limit exceeded. Try again at ${new Date(response.rateLimitError.resetAt).toLocaleString()}`);
        } else {
          setError(response.error);
        }
        return null;
      }
      
      return response;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      return null;
    } finally {
      setIsLoading(false);
    }
  };
  
  return {
    generateDiagram,
    rateLimit,
    isLoading,
    error,
  };
}

// Usage in component
function DiagramGenerator() {
  const { generateDiagram, rateLimit, isLoading, error } = useDiagramGenerator({
    apiKey: 'ak_live_your_api_key_here'
  });
  
  const handleGenerate = async () => {
    const result = await generateDiagram('Create a flowchart', 'flowchart');
    if (result) {
      console.log('Generated:', result.svg);
    }
  };
  
  return (
    <div>
      <button onClick={handleGenerate} disabled={isLoading}>
        Generate Diagram
      </button>
      
      {rateLimit && (
        <div>
          Remaining requests: {rateLimit.remaining}/{rateLimit.limit}
          <br />
          Resets at: {rateLimit.resetAt.toLocaleString()}
        </div>
      )}
      
      {error && <div className="error">{error}</div>}
    </div>
  );
}
*/

/**
 * Example 5: Retry Logic with Exponential Backoff
 */
async function example5_retryWithBackoff() {
  const apiKey = 'ak_live_your_api_key_here';
  const maxRetries = 3;
  
  async function generateWithRetry(
    prompt: string,
    retryCount = 0
  ): Promise<DiagramGenerationSuccess | null> {
    try {
      const { response } = await generateDiagram(apiKey, prompt);
      
      if (response.success) {
        return response;
      }
      
      // If rate limited, wait and retry
      if (response.rateLimitError && retryCount < maxRetries) {
        const waitTime = response.rateLimitError.retryAfter * 1000;
        console.log(`⏳ Rate limited. Waiting ${response.rateLimitError.retryAfter}s before retry...`);
        
        await new Promise(resolve => setTimeout(resolve, waitTime));
        return generateWithRetry(prompt, retryCount + 1);
      }
      
      // Other errors
      console.error('❌ Generation failed:', response.error);
      return null;
    } catch (error) {
      if (retryCount < maxRetries) {
        const backoffTime = Math.pow(2, retryCount) * 1000; // Exponential backoff
        console.log(`⏳ Error occurred. Retrying in ${backoffTime / 1000}s...`);
        
        await new Promise(resolve => setTimeout(resolve, backoffTime));
        return generateWithRetry(prompt, retryCount + 1);
      }
      
      console.error('❌ Max retries exceeded');
      return null;
    }
  }
  
  const result = await generateWithRetry('Create a sequence diagram');
  if (result) {
    console.log('✅ Successfully generated after retries!');
  }
}

/**
 * Example 6: Using FingerprintJS (Production-Ready)
 */
// First, install: npm install @fingerprintjs/fingerprintjs
/*
import FingerprintJS from '@fingerprintjs/fingerprintjs';

async function getProductionFingerprint(): Promise<string> {
  // Initialize FingerprintJS
  const fp = await FingerprintJS.load();
  
  // Get visitor identifier
  const result = await fp.get();
  
  // The visitor identifier
  return result.visitorId;
}

async function generateDiagramWithFingerprintJS(
  apiKey: string,
  userPrompt: string
) {
  const browserFingerprint = await getProductionFingerprint();
  
  const response = await fetch('https://your-app.vercel.app/api/v1/diagrams/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      userPrompt,
      browserFingerprint,
    }),
  });
  
  return response.json();
}
*/

// ============================================
// 4. Testing the Rate Limit
// ============================================

/**
 * Test function to verify rate limiting works
 */
async function testRateLimiting() {
  const apiKey = 'ak_live_your_api_key_here';
  const limit = 10; // Adjust based on your MAX_REQUESTS_PER_DAY_PER_FINGERPRINT
  
  console.log(`🧪 Testing rate limiting (limit: ${limit} requests/day)...`);
  
  for (let i = 1; i <= limit + 5; i++) {
    console.log(`\n--- Request ${i} ---`);
    
    const { response, rateLimit } = await generateDiagram(
      apiKey,
      `Test request ${i}`,
      'flowchart'
    );
    
    if (rateLimit) {
      console.log(`Rate limit: ${rateLimit.remaining}/${rateLimit.limit} remaining`);
    }
    
    if (response.success) {
      console.log('✅ Success');
    } else {
      console.log('❌ Failed:', response.error);
      
      if (response.rateLimitError) {
        console.log('Rate limit info:', response.rateLimitError);
        break; // Stop testing after hitting rate limit
      }
    }
    
    // Small delay between requests
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  console.log('\n🧪 Rate limiting test complete!');
}

// ============================================
// Run Examples
// ============================================

// Uncomment to run examples:
// example1_basicUsage();
// example2_handleRateLimitError();
// example3_displayRateLimitInfo();
// example5_retryWithBackoff();
// testRateLimiting();

export {
  generateBrowserFingerprint,
  generateDiagram,
  type DiagramGenerationRequest,
  type DiagramGenerationResponse,
  type RateLimitInfo,
};

