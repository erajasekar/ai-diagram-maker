/**
 * Example: API Diagram Generation
 * 
 * This example demonstrates how to use the /api/diagrams/generate endpoint
 * to create diagrams programmatically using API key authentication.
 */

// Type definitions for the API
export interface GenerateDiagramRequest {
  userPrompt: string;
  diagramType?: 'flowchart' | 'architecture' | 'sequence' | 'erd' | 'network' | 'workflow' | 'uml' | 'mindmap';
  browserFingerprint?: string;
}

export interface GenerateDiagramResponse {
  success: boolean;
  svg?: string;
  d2Code?: string;
  text?: string;
  error?: string;
  details?: string;
  rateLimitError?: {
    message: string;
    retryAfter?: number;
  };
  // Token usage tracking (available on success)
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  modelUsed?: string;
}

/**
 * Generate a diagram using the API
 */
async function generateDiagram(
  apiKey: string,
  request: GenerateDiagramRequest
): Promise<GenerateDiagramResponse> {
  const response = await fetch('http://localhost:3000/api/v1/diagrams/generate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${result.details || result.error}`);
  }

  return result;
}

/**
 * Example 1: Architecture Diagram
 */
async function exampleArchitectureDiagram() {
  const apiKey = process.env.API_KEY || 'your-api-key-here';

  try {
    const result = await generateDiagram(apiKey, {
      userPrompt: 'Create a modern web application architecture with Next.js frontend, Express.js backend, PostgreSQL database, Redis cache, and AWS S3 storage',
      diagramType: 'architecture',
    });

    console.log('✅ Architecture diagram generated successfully!');
    console.log('SVG length:', result.svg?.length);
    console.log('D2 code length:', result.d2Code?.length);
    
    // Display token usage information
    if (result.usage) {
      console.log('\n📊 Token Usage:');
      console.log('  Prompt tokens:', result.usage.promptTokens);
      console.log('  Completion tokens:', result.usage.completionTokens);
      console.log('  Total tokens:', result.usage.totalTokens);
      console.log('  Credits used:', Math.ceil(result.usage.totalTokens / 1000));
      console.log('  Model:', result.modelUsed);
    }
    
    console.log('\nD2 Code:\n', result.d2Code);
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

/**
 * Example 2: Flowchart Diagram
 */
async function exampleFlowchartDiagram() {
  const apiKey = process.env.API_KEY || 'your-api-key-here';

  try {
    const result = await generateDiagram(apiKey, {
      userPrompt: 'Create a user authentication flow: start -> check if logged in -> if yes go to dashboard, if no show login form -> validate credentials -> if valid create session and go to dashboard, if invalid show error',
      diagramType: 'flowchart',
    });

    console.log('✅ Flowchart diagram generated successfully!');
    console.log('SVG length:', result.svg?.length);
    console.log('D2 code length:', result.d2Code?.length);
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

/**
 * Example 3: ERD Diagram
 */
async function exampleERDDiagram() {
  const apiKey = process.env.API_KEY || 'your-api-key-here';

  try {
    const result = await generateDiagram(apiKey, {
      userPrompt: 'Create an ERD for a blog system with Users (id, name, email), Posts (id, title, content, userId), and Comments (id, content, postId, userId)',
      diagramType: 'erd',
    });

    console.log('✅ ERD diagram generated successfully!');
    console.log('SVG length:', result.svg?.length);
    console.log('D2 code length:', result.d2Code?.length);
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

/**
 * Example 4: Batch Generation with Error Handling
 */
async function exampleBatchGeneration() {
  const apiKey = process.env.API_KEY || 'your-api-key-here';

  const prompts = [
    { prompt: 'API gateway routing requests to microservices', type: 'architecture' as const },
    { prompt: 'Order processing workflow from cart to delivery', type: 'workflow' as const },
    { prompt: 'Database schema for e-commerce platform', type: 'erd' as const },
  ];

  console.log(`Generating ${prompts.length} diagrams...\n`);

  for (const [index, { prompt, type }] of prompts.entries()) {
    try {
      console.log(`[${index + 1}/${prompts.length}] Generating ${type} diagram...`);
      const result = await generateDiagram(apiKey, {
        userPrompt: prompt,
        diagramType: type,
      });

      console.log(`✅ Success! SVG: ${result.svg?.length} bytes, D2: ${result.d2Code?.length} bytes\n`);
    } catch (error) {
      if (error instanceof Error) {
        console.error(`❌ Failed: ${error.message}\n`);
      }
    }
  }
}

/**
 * Example 5: Error Handling - Insufficient Credits
 */
async function exampleErrorHandling() {
  const apiKey = process.env.API_KEY || 'your-api-key-here';

  try {
    const result = await generateDiagram(apiKey, {
      userPrompt: 'Simple flowchart with start and end',
      diagramType: 'flowchart',
    });

    console.log('✅ Diagram generated:', result.success);
  } catch (error) {
    if (error instanceof Error) {
      console.error('❌ Error occurred:', error.message);
      
      // Handle specific error types
      if (error.message.includes('402')) {
        console.log('💳 Please upgrade your plan to get more credits');
      } else if (error.message.includes('429')) {
        console.log('⏱️  Rate limit exceeded. Please try again later');
      } else if (error.message.includes('422')) {
        console.log('🔧 D2 compilation error. The generated code was invalid');
      }
    }
  }
}

// Run examples
if (require.main === module) {
  console.log('=== Diagram Generation API Examples ===\n');
  
  // Uncomment the example you want to run:
  // exampleArchitectureDiagram();
  // exampleFlowchartDiagram();
  // exampleERDDiagram();
  // exampleBatchGeneration();
  // exampleErrorHandling();
  
  console.log('\n💡 Tip: Set your API key in the API_KEY environment variable');
  console.log('Example: API_KEY=sk_your_key_here npm run example');
}

